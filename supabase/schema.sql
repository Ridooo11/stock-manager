CREATE TABLE user_profiles (
  id        uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email     text NOT NULL,
  nombre    text NOT NULL,
  role      text NOT NULL DEFAULT 'vendedor'
            CHECK (role IN ('admin', 'vendedor', 'deposito')),
  activo    boolean NOT NULL DEFAULT true,
  creado_en timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE productos (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nombre              text NOT NULL,
  sku                 text NOT NULL UNIQUE,
  ean                 text,
  categoria           text NOT NULL DEFAULT 'General',
  proveedor           text,
  descripcion         text,
  ubicacion           text,
  stock_actual        integer NOT NULL DEFAULT 0 CHECK (stock_actual >= 0),
  stock_minimo        integer NOT NULL DEFAULT 0 CHECK (stock_minimo >= 0),
  costo               numeric(12,2) NOT NULL DEFAULT 0,
  precio              numeric(12,2) NOT NULL DEFAULT 0,
  activo              boolean NOT NULL DEFAULT true,
  deleted_at          timestamptz,
  ml_item_id          text UNIQUE,
  ml_precio           numeric(12,2),
  ml_estado           text CHECK (ml_estado IN ('active','paused','closed')),
  ml_sync_auto        boolean NOT NULL DEFAULT false,
  ml_pausa_sin_stock  boolean NOT NULL DEFAULT true,
  foto_url            text,
  creado_en           timestamptz NOT NULL DEFAULT now(),
  actualizado_en      timestamptz NOT NULL DEFAULT now()
);

CREATE SEQUENCE venta_numero_seq START 1001;

CREATE TABLE ventas (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  numero           text UNIQUE,
  canal            text NOT NULL DEFAULT 'deposito'
                   CHECK (canal IN ('deposito','mercadolibre')),
  cliente          text,
  vendedor_id      uuid NOT NULL REFERENCES auth.users(id),
  metodo_pago      text NOT NULL
                   CHECK (metodo_pago IN ('efectivo','tarjeta','transferencia','cuenta_corriente')),
  subtotal         numeric(12,2) NOT NULL DEFAULT 0,
  descuento        numeric(5,2)  NOT NULL DEFAULT 0,
  total            numeric(12,2) NOT NULL DEFAULT 0,
  estado           text NOT NULL DEFAULT 'completada'
                   CHECK (estado IN ('completada','anulada','pendiente')),
  motivo_anulacion text,
  ml_order_id      text,
  creado_en        timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE movimientos (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  producto_id     uuid NOT NULL REFERENCES productos(id),
  tipo            text NOT NULL
                  CHECK (tipo IN ('entrada','salida','ajuste','venta','devolucion')),
  cantidad        integer NOT NULL,
  stock_anterior  integer NOT NULL,
  stock_final     integer NOT NULL,
  motivo          text,
  usuario_id      uuid NOT NULL REFERENCES auth.users(id),
  creado_en       timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE venta_items (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  venta_id        uuid NOT NULL REFERENCES ventas(id) ON DELETE CASCADE,
  producto_id     uuid NOT NULL REFERENCES productos(id),
  cantidad        integer NOT NULL CHECK (cantidad > 0),
  precio_unitario numeric(12,2) NOT NULL,
  subtotal        numeric(12,2) NOT NULL
);

CREATE TABLE ml_publicaciones (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ml_item_id     text NOT NULL UNIQUE,
  producto_id    uuid REFERENCES productos(id),
  nombre         text NOT NULL,
  sku            text,
  precio_ml      numeric(12,2) NOT NULL DEFAULT 0,
  precio_interno numeric(12,2),
  stock          integer NOT NULL DEFAULT 0,
  estado         text NOT NULL DEFAULT 'active'
                 CHECK (estado IN ('active','paused','closed')),
  salud          integer NOT NULL DEFAULT 100 CHECK (salud BETWEEN 0 AND 100),
  visitas_7d     integer NOT NULL DEFAULT 0,
  catalog_leader boolean NOT NULL DEFAULT false,
  foto_url       text,
  creado_en      timestamptz NOT NULL DEFAULT now(),
  actualizado_en timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE ml_ordenes (
  id                   uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ml_order_id          text NOT NULL UNIQUE,
  producto_id          uuid REFERENCES productos(id),
  producto_nombre      text NOT NULL,
  producto_sku         text,
  comprador_nombre     text NOT NULL,
  comprador_reputacion text,
  cantidad             integer NOT NULL DEFAULT 1,
  precio_unitario      numeric(12,2) NOT NULL DEFAULT 0,
  total                numeric(12,2) NOT NULL DEFAULT 0,
  comision             numeric(12,2) NOT NULL DEFAULT 0,
  costo_envio          numeric(12,2) NOT NULL DEFAULT 0,
  neto                 numeric(12,2) NOT NULL DEFAULT 0,
  estado               text NOT NULL DEFAULT 'pending'
                       CHECK (estado IN ('pending','paid','ready_to_ship','shipped','delivered','cancelled')),
  envio_tipo           text,
  envio_cp             text,
  creado_en            timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE ml_preguntas (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ml_question_id   text NOT NULL UNIQUE,
  producto_id      uuid REFERENCES productos(id),
  producto_nombre  text NOT NULL,
  producto_sku     text,
  comprador_nombre text NOT NULL,
  texto            text NOT NULL,
  respuesta        text,
  respondida       boolean NOT NULL DEFAULT false,
  creado_en        timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE ml_tokens (
  id            integer PRIMARY KEY,
  access_token  text NOT NULL,
  refresh_token text,
  expires_at    timestamptz NOT NULL,
  ml_user_id    text NOT NULL DEFAULT '',
  ml_nickname   text NOT NULL DEFAULT '',
  creado_en     timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE ml_logs (
  id        uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tipo      text NOT NULL,
  accion    text NOT NULL,
  recurso   text,
  estado    text NOT NULL DEFAULT 'ok' CHECK (estado IN ('ok','error')),
  detalle   text,
  creado_en timestamptz NOT NULL DEFAULT now()
);


CREATE OR REPLACE FUNCTION get_my_role()
RETURNS text LANGUAGE sql SECURITY DEFINER STABLE
SET search_path = public
AS $$
  SELECT role FROM public.user_profiles WHERE id = auth.uid()
$$;

-- Auto-crear perfil al registrar un usuario en auth
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.user_profiles (id, email, nombre, role)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'nombre', split_part(NEW.email, '@', 1)),
    COALESCE(NEW.raw_user_meta_data->>'role', 'vendedor')
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;


CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  NEW.actualizado_en = now();
  RETURN NEW;
END;
$$;

-- Auto-generar número de venta
CREATE OR REPLACE FUNCTION generate_venta_numero()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.numero IS NULL OR NEW.numero = '' THEN
    NEW.numero := 'V-' || to_char(now(), 'YYYY') || '-'
                  || LPAD(nextval('venta_numero_seq')::text, 4, '0');
  END IF;
  RETURN NEW;
END;
$$;


CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

CREATE TRIGGER productos_updated_at
  BEFORE UPDATE ON productos
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER ml_publicaciones_updated_at
  BEFORE UPDATE ON ml_publicaciones
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER ventas_numero
  BEFORE INSERT ON ventas
  FOR EACH ROW EXECUTE FUNCTION generate_venta_numero();


ALTER TABLE user_profiles    ENABLE ROW LEVEL SECURITY;
ALTER TABLE productos         ENABLE ROW LEVEL SECURITY;
ALTER TABLE movimientos        ENABLE ROW LEVEL SECURITY;
ALTER TABLE ventas             ENABLE ROW LEVEL SECURITY;
ALTER TABLE venta_items        ENABLE ROW LEVEL SECURITY;
ALTER TABLE ml_tokens          ENABLE ROW LEVEL SECURITY;
ALTER TABLE ml_publicaciones   ENABLE ROW LEVEL SECURITY;
ALTER TABLE ml_ordenes         ENABLE ROW LEVEL SECURITY;
ALTER TABLE ml_preguntas       ENABLE ROW LEVEL SECURITY;
ALTER TABLE ml_logs            ENABLE ROW LEVEL SECURITY;


CREATE POLICY "ver propio perfil"
  ON user_profiles FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "admin: gestionar perfiles"
  ON user_profiles FOR ALL
  USING (get_my_role() = 'admin');

-- productos: todos leen (sin borrados), admin/depósito escriben
CREATE POLICY "leer productos"
  ON productos FOR SELECT
  USING (auth.role() = 'authenticated' AND deleted_at IS NULL);

CREATE POLICY "crear productos"
  ON productos FOR INSERT
  WITH CHECK (get_my_role() IN ('admin','deposito'));

CREATE POLICY "editar productos"
  ON productos FOR UPDATE
  USING (get_my_role() IN ('admin','deposito'));

CREATE POLICY "eliminar productos"
  ON productos FOR DELETE
  USING (get_my_role() = 'admin');


CREATE POLICY "leer movimientos"
  ON movimientos FOR SELECT
  USING (auth.role() = 'authenticated');

CREATE POLICY "crear movimientos"
  ON movimientos FOR INSERT
  WITH CHECK (get_my_role() IN ('admin','deposito'));


CREATE POLICY "leer ventas"
  ON ventas FOR SELECT
  USING (auth.role() = 'authenticated');

CREATE POLICY "crear ventas"
  ON ventas FOR INSERT
  WITH CHECK (get_my_role() IN ('admin','vendedor'));

CREATE POLICY "actualizar ventas"
  ON ventas FOR UPDATE
  USING (get_my_role() = 'admin');


CREATE POLICY "leer venta_items"
  ON venta_items FOR SELECT
  USING (auth.role() = 'authenticated');

CREATE POLICY "crear venta_items"
  ON venta_items FOR INSERT
  WITH CHECK (get_my_role() IN ('admin','vendedor'));


CREATE POLICY "admin: ver tokens ML"
  ON ml_tokens FOR SELECT
  USING (get_my_role() = 'admin');

CREATE POLICY "admin: gestionar tokens ML"
  ON ml_tokens FOR ALL
  USING (get_my_role() = 'admin');


CREATE POLICY "leer ml_publicaciones"
  ON ml_publicaciones FOR SELECT
  USING (auth.role() = 'authenticated');

CREATE POLICY "gestionar ml_publicaciones"
  ON ml_publicaciones FOR ALL
  USING (get_my_role() = 'admin');


CREATE POLICY "leer ml_ordenes"
  ON ml_ordenes FOR SELECT
  USING (auth.role() = 'authenticated');

CREATE POLICY "gestionar ml_ordenes"
  ON ml_ordenes FOR ALL
  USING (get_my_role() = 'admin');


CREATE POLICY "leer ml_preguntas"
  ON ml_preguntas FOR SELECT
  USING (auth.role() = 'authenticated');

CREATE POLICY "crear ml_preguntas"
  ON ml_preguntas FOR INSERT
  WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "responder ml_preguntas"
  ON ml_preguntas FOR UPDATE
  USING (get_my_role() IN ('admin','vendedor'));


CREATE POLICY "leer ml_logs"
  ON ml_logs FOR SELECT
  USING (auth.role() = 'authenticated');

CREATE POLICY "crear ml_logs"
  ON ml_logs FOR INSERT
  WITH CHECK (auth.role() = 'authenticated');



CREATE INDEX idx_productos_sku        ON productos(sku);
CREATE INDEX idx_productos_categoria  ON productos(categoria);
CREATE INDEX idx_productos_activo     ON productos(activo) WHERE deleted_at IS NULL;
CREATE INDEX idx_movimientos_producto ON movimientos(producto_id);
CREATE INDEX idx_movimientos_creado   ON movimientos(creado_en DESC);
CREATE INDEX idx_ventas_canal         ON ventas(canal);
CREATE INDEX idx_ventas_creado        ON ventas(creado_en DESC);
CREATE INDEX idx_ventas_estado        ON ventas(estado);
CREATE INDEX idx_venta_items_venta    ON venta_items(venta_id);
CREATE INDEX idx_ml_ordenes_estado    ON ml_ordenes(estado);
CREATE INDEX idx_ml_preguntas_resp    ON ml_preguntas(respondida);


-- USUARIO INICIAL
-- Pasos:
--   1. Supabase > Authentication > Users > Add user
--   2. Copiá el UUID asignado
--   3. Reemplazá '<UUID>' abajo y ejecutá solo ese bloque


/*
INSERT INTO user_profiles (id, email, nombre, role)
VALUES (
  '<UUID>',
  'admin@deposito.com.ar',
  'Administrador',
  'admin'
)
ON CONFLICT (id) DO UPDATE SET role = 'admin', nombre = 'Administrador';
*/
