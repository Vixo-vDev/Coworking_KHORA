-- Datos iniciales tomados del prototipo. Se puede ejecutar varias veces.

INSERT INTO sedes (id_sede, nombre, zona_horaria) VALUES
  ('sede-1', 'KHORA Coworking Spaces', 'America/Mexico_City')
ON CONFLICT (id_sede) DO NOTHING;

INSERT INTO membresias (plan, etiqueta, descuento_salas_pct, creditos_mensuales) VALUES
  ('none', 'Sin Membresía (Regular)', 0, 0),
  ('flex', 'Plan Flex', 5, 6),
  ('professional', 'Plan Professional', 10, 15),
  ('business', 'Plan Business VIP', 15, 30)
ON CONFLICT (plan) DO NOTHING;

INSERT INTO espacios
  (id_espacio, id_sede, nombre, codigo, tipo, etiqueta_tipo, capacidad, tarifa_hora, caracteristicas, estado, piso, descripcion, imagen_url)
VALUES
  ('space-1', 'sede-1', 'Sala Ágora', 'AG-01', 'basic', 'Sala Básica (4 pers)', 4, 280, ARRAY['Smart TV 55" 4K', 'Pizarrón magnético de cristal', 'Sillas Herman Miller Setu', 'WiFi 6 Dedicado', 'Tomas eléctricas integradas']::text[], 'active', 'Nivel 2', 'Espacio íntimo optimizado para reuniones 1 a 1, sesiones de asesoría o videollamadas con luz natural indirecta.', 'https://images.unsplash.com/photo-1542744173-8e7e53415bb0?w=600&auto=format&fit=crop&q=80'),
  ('space-2', 'sede-1', 'Sala Prisma', 'PR-02', 'medium', 'Sala Mediana (8 pers)', 8, 480, ARRAY['Pantalla 75" 4K HDR', 'Cámara PTZ Logitech Rally', 'Micrófonos perimetrales bi-direccionales', 'Panel acústico de roble escandinavo', 'Conexión HDMI / AirPlay']::text[], 'active', 'Nivel 3', 'Diseñada para sprints de diseño, presentaciones de equipo y juntas con clientes híbridos de alta definición.', 'https://images.unsplash.com/photo-1517502884422-41eaead166d4?w=600&auto=format&fit=crop&q=80&h=400&crop=left'),
  ('space-3', 'sede-1', 'Sala Cúpula Boardroom', 'CP-03', 'premium', 'Boardroom Premium (16 pers)', 16, 850, ARRAY['Display Samsung The Wall 85"', 'Audio Bose FreeSpace oculto', 'Consola Crestron táctil', 'Estación Nespresso Privada', 'Mesa de nogal sólido con enchufes retráctiles']::text[], 'active', 'Nivel 4 (Penthouse)', 'La sala insignia de KHORA. Ambientes de alta dirección, consejos de administración y firmas notariales con total privacidad.', 'https://images.unsplash.com/photo-1517502884422-41eaead166d4?w=600&auto=format&fit=crop&q=80'),
  ('space-4', 'sede-1', 'Cabina Focus Norte', 'CB-01', 'individual', 'Cabina Individual (1 pers)', 1, 140, ARRAY['Insonorización acústica 38dB', 'Luz LED dimerizable', 'Ventilación activa continua', 'Conexión Gigabit Ethernet', 'Escritorio con altura ajustable']::text[], 'active', 'Nivel 2', 'Cabina ultra silenciosa para llamadas de alta confidencialidad, entrevistas y sesiones de deep work sin distracciones.', 'https://images.unsplash.com/photo-1497215728101-856f4ea42174?w=600&auto=format&fit=crop&q=80'),
  ('space-5', 'sede-1', 'Cabina Focus Sur', 'CB-02', 'individual', 'Cabina Individual (1 pers)', 1, 140, ARRAY['Insonorización acústica 38dB', 'Luz cálida y fría', 'Ventilación silenciosa', 'Puerto USB-C 100W PD', 'Silla ergonómica alta']::text[], 'active', 'Nivel 3', 'Punto de enfoque personal para llamadas con clientes internacionales o grabaciones de podcasts.', 'https://images.unsplash.com/photo-1497215728101-856f4ea42174?w=600&auto=format&fit=crop&q=80&h=400&crop=right'),
  ('space-6', 'sede-1', 'Estación iMac Retina 4.5K', 'DK-01', 'desk', 'Escritorio con Computadora', 1, 90, ARRAY['Apple iMac 24" M3 Retina', 'Magic Keyboard & Mouse', 'Silla Herman Miller Aeron', 'Lámpara BenQ ScreenBar', 'Acepta Créditos de Membresía (1 cr/h)']::text[], 'active', 'Nivel 1 (Open Space)', 'Estación de trabajo dedicada lista para diseñadores, editores de video o desarrolladores que requieren potencia gráfica.', 'https://images.unsplash.com/photo-1518455027359-f3f8164ba6bd?w=600&auto=format&fit=crop&q=80'),
  ('space-7', 'sede-1', 'Estación Dual Monitor PC', 'DK-02', 'desk', 'Escritorio con Computadora', 1, 90, ARRAY['PC Intel i9 + 64GB RAM', 'Doble Monitor Dell 27" 4K', 'Teclado Mecánico Keychron', 'Thunderbolt Dock 12 puertos', 'Acepta Créditos de Membresía (1 cr/h)']::text[], 'active', 'Nivel 1 (Open Space)', 'Puesto de alta productividad para programación, análisis financiero y flujos multitarea pesados.', 'https://images.unsplash.com/photo-1587829741301-dc798b83add3?w=600&auto=format&fit=crop&q=80')
ON CONFLICT (id_espacio) DO NOTHING;

INSERT INTO extras (id_extra, nombre, costo_unitario, tipo_cobro, descripcion, categoria) VALUES
  ('extra-1', 'Proyector Láser 4K Ultra HD', 160, 'per_booking', '3,800 lúmenes con corrección trapezoidal y cable óptico HDMI de alta velocidad.', 'tech'),
  ('extra-2', 'Kit Poly Studio Bar & Micrófonos Inalámbricos', 220, 'per_booking', 'Encuadre facial automático con cancelación de ruido Acoustic Fence.', 'tech'),
  ('extra-3', 'Servicio de Café de Especialidad & Repostería', 95, 'per_hour', 'Café de grano de Chiapas/Veracruz, infusiones artesanales y galletas de mantequilla.', 'catering'),
  ('extra-4', 'Pizarra Móvil Magnética XXL', 70, 'per_booking', 'Pizarra de vidrio templado de 180x120cm con plumones recargables y post-its.', 'comfort'),
  ('extra-5', 'Monitor Portátil USB-C Extra 16"', 110, 'per_booking', 'Pantalla secundaria liviana para laptops de ponentes o moderadores.', 'tech'),
  ('extra-6', 'Pack Bebidas & Agua Mineral Artesanal (10 u)', 180, 'per_booking', 'Selección de botellas de vidrio de agua de manantial y kombuchas locales.', 'catering')
ON CONFLICT (id_extra) DO NOTHING;
