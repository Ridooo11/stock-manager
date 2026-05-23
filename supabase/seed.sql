

INSERT INTO productos (nombre, sku, ean, categoria, proveedor, descripcion, ubicacion, stock_actual, stock_minimo, costo, precio, activo, ml_item_id, ml_precio, ml_estado, ml_sync_auto, ml_pausa_sin_stock) VALUES


('Auriculares Bluetooth JBL Tune 510BT',  'EL-AUR-001', '4010158212908', 'Electrónica',  'Sound Import S.A.',     'Auriculares on-ear inalámbricos, 40hs de batería, carga rápida 5min.',    'A-12-03', 47,  10, 24500,  38900, true,  'MLA1234567890', 41900,  'active',  true,  true),
('Cable USB-C a Lightning 1m',             'EL-CAB-014', '0885370818765', 'Electrónica',  'TecnoMayorista',        'Cable trenzado nylon, carga rápida 20W, datos 480Mbps.',                  'A-04-11',  8,  25,  1850,   3490, true,  'MLA9876543210',  3990,  'active',  true,  true),
('Memoria microSD 128GB Kingston',         'EL-MEM-003', '0740617298697', 'Electrónica',  'TecnoMayorista',        'Clase 10, velocidad lectura 100MB/s, incluye adaptador SD.',              'A-15-01', 62,  15,  6400,  11900, true,  'MLA6677889900', 12990,  'active',  true,  true),
('Mouse inalámbrico Logitech M170',        'EL-MOU-009', '5099206027664', 'Electrónica',  'Sound Import S.A.',     'Mouse óptico, receptor USB nano, batería 18 meses, 3 botones.',           'A-09-07',  5,  12,  4800,   8900, true,  'MLA3344556677',  9500,  'active',  true,  true),
('Pendrive 64GB Sandisk USB 3.0',          'EL-PEN-027', '0619659161507', 'Electrónica',  'TecnoMayorista',        'Velocidad lectura 100MB/s, escritura 40MB/s, cuerpo metálico.',           'A-15-04', 78,  20,  3200,   5900, true,  'MLA5566778899',  6490,  'active',  true,  true),
('Parlante Bluetooth portátil JBL Go 3',   'EL-PAR-008', '6925281993244', 'Electrónica',  'Sound Import S.A.',     'IP67 resistente al agua, 5hs batería, peso 209g, USB-C.',                 'A-12-09', 19,   8, 28900,  44900, true,  'MLA8899001122', 47900,  'active',  true,  true),


('Lámpara LED de escritorio articulada',   'HG-LAM-007', '7798089020341', 'Hogar',        'Iluminar SRL',          'Luz blanca/cálida/neutra, intensidad regulable, puerto USB carga.',       'C-02-05', 23,   8,  8200,  14500, true,  'MLA5544332211', 15500,  'paused',  true,  true),
('Olla a presión 5L acero inoxidable',     'HG-OLL-018', '7794410726351', 'Hogar',        'Casa Bazar',            'Válvula de seguridad triple, fondo difusor, apta todo fuego.',            'C-07-04',  0,   6, 22500,  36900, true,  NULL,             NULL,   NULL,      false, true),
('Set 6 vasos de vidrio templado 350ml',   'HG-VAS-045', '7798023451234', 'Hogar',        'Casa Bazar',            'Vidrio templado extra resistente, aptos lavavajillas.',                  'C-11-02', 89,  20,  5600,   9800, true,  'MLA4455667788', 10500,  'active',  true,  true),
('Sábanas 2 plazas microfibra 144 hilos',  'HG-SAB-052', '7896541230987', 'Hogar',        'Textil Norte',          '100% microfibra peinada, incluye: 1 sábana bajera, 1 encimera, 2 funda.','D-04-01',  3,   8, 11200,  18900, true,  'MLA7788990011', 19900,  'active',  true,  true),
('Mate calabaza forrado en cuero',         'HG-MAT-033', '7790001234567', 'Hogar',        'Artesanías del Litoral','Calabaza curada, forro cuero vacuno, bombilla alpaca incluida.',          'C-09-06', 27,  10,  4200,   7900, true,  'MLA9900112233',  8500,  'active',  true,  true),


('Taladro percutor Bosch GSB 550W',        'FE-TAL-022', '3165140587624', 'Ferretería',   'Herramientas del Sur',  '550W, 3000 RPM, portabrocas 10mm, incluye maletín y set brocas.',         'F-08-02', 14,   5, 38900,  62500, true,  'MLA1122334455', 67900,  'active',  true,  true),
('Juego de llaves combinadas 12 piezas',   'FE-LLA-031', '4006825204049', 'Ferretería',   'Herramientas del Sur',  'Acero cromo vanadio, tamaños 8 al 19mm, estuche enrollable.',             'F-03-09', 31,  10, 15400,  24900, true,  'MLA2233445566', 26500,  'active',  true,  true),
('Cinta métrica 5m profesional Stanley',   'FE-MET-015', '0076174330232', 'Ferretería',   'Herramientas del Sur',  'Cinta de acero, freno automático, gancho magnético, cuerpo goma.',       'F-12-08', 42,  15,  2800,   4900, true,  'MLA6677880011',  5290,  'active',  true,  true),
('Destornillador Phillips #2 mango goma',  'FE-DES-019', '4006825009886', 'Ferretería',   'Herramientas del Sur',  'Punta endurecida, mango bicomponente antideslizante, largo 150mm.',      'F-15-03', 156, 30,  1200,   2490, true,  NULL,             NULL,   NULL,      false, false);



-- (usa el UUID del usuario admin — reemplazar si es necesario)

DO $$
DECLARE
  admin_id uuid;
  p_aur    uuid;
  p_cab    uuid;
  p_mem    uuid;
  p_oll    uuid;
  p_sab    uuid;
  p_par    uuid;
  p_des    uuid;
BEGIN

  SELECT up.id INTO admin_id
  FROM user_profiles up
  WHERE up.role = 'admin'
  LIMIT 1;

  IF admin_id IS NULL THEN
    RAISE NOTICE 'No se encontró usuario admin. Creá uno primero y volvé a ejecutar los movimientos.';
    RETURN;
  END IF;

  SELECT id INTO p_aur FROM productos WHERE sku = 'EL-AUR-001';
  SELECT id INTO p_cab FROM productos WHERE sku = 'EL-CAB-014';
  SELECT id INTO p_mem FROM productos WHERE sku = 'EL-MEM-003';
  SELECT id INTO p_oll FROM productos WHERE sku = 'HG-OLL-018';
  SELECT id INTO p_sab FROM productos WHERE sku = 'HG-SAB-052';
  SELECT id INTO p_par FROM productos WHERE sku = 'EL-PAR-008';
  SELECT id INTO p_des FROM productos WHERE sku = 'FE-DES-019';

  INSERT INTO movimientos (producto_id, tipo, cantidad, stock_anterior, stock_final, motivo, usuario_id, creado_en) VALUES
    (p_aur, 'salida',  -2,  49, 47, 'Venta V-2026-0142',          admin_id, now() - interval '3 hours'),
    (p_aur, 'salida',  -1,  50, 49, 'Venta V-2026-0141',          admin_id, now() - interval '4 hours'),
    (p_mem, 'entrada', 50,  12, 62, 'Recepción OC-2026-088',       admin_id, now() - interval '5 hours'),
    (p_oll, 'ajuste',  -2,   2,  0, 'Ajuste por inventario físico',admin_id, now() - interval '6 hours'),
    (p_par, 'salida',  -1,  20, 19, 'Venta V-2026-0136',          admin_id, now() - interval '28 hours'),
    (p_des, 'entrada', 100, 56,156, 'Recepción OC-2026-087',       admin_id, now() - interval '29 hours'),
    (p_sab, 'salida',  -5,   8,  3, 'Devolución a proveedor',      admin_id, now() - interval '52 hours'),
    (p_cab, 'ajuste',  -3,  11,  8, 'Producto dañado en depósito', admin_id, now() - interval '53 hours');

  RAISE NOTICE 'Seed completado: 15 productos y 8 movimientos insertados.';
END;
$$;
