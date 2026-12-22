# START IoT · margen y disponibilidad

## Fuente del catálogo físico

El proyecto de Apps Script se mantiene fuera del monorepo. El parche acumulado
`tools/feed/Productos-29.patch` corresponde a `Productos.js` de la propuesta @29
(base local 12b6e51). Incluye las correcciones previas de duplicados y agotados
de cec93bb y la de margen de bd66496. En una copia limpia de esa base, desde
la raíz que contiene Productos.js, usar rutas absolutas al parche y a la prueba.

```sh
git apply --check /ruta/tools/feed/Productos-29.patch
git apply /ruta/tools/feed/Productos-29.patch
node /ruta/tools/feed/margen.cjs Productos.js
```

No aplicar dos veces ni sobre una versión divergente. La publicación del script
y la comprobación del feed desplegado quedan pendientes. Publicar solo la web
no activa el filtro de margen. El costo positivo informado debe ser inferior al
precio original y al redondeado en COP. La respuesta usa una lista explícita de
campos sin costo. Un costo vacío no descarta por sí solo el producto.

La tabla histórica producto puede conservar publicado=true. El backend no
consulta esas filas para ofrecer productos. StartIotApplicationTests comprueba
que existen filas marcadas y que las rutas de listado, ficha y administración
devuelven 404 incluso autenticadas. No se modificaron datos históricos.

## Regresión de carrito

En Chrome de 1280 y 390 px, añadir GPSXYZ a 100.000 COP con stock 1. Recargar
/carrito con el mismo feed, después con fallo de red y por último con stock 0
como única fila. Solo el primer caso ofrece enlace. El error conserva el artículo
para reintentar y el éxito vacío lo retira. Karma también verifica carga inicial,
reintento y recarga pendiente. Checkout continúa apagado.

## Decisiones pendientes de Cristian

- Definir cuándo caducan las reservas y cómo conciliar las entregadas con
  existencias de la hoja para evitar descontar dos veces. V14 no marca las
  reservas históricas.
- Decidir si la fuente única incluye los servicios Start AI y NEXUS. Siguen en
  PostgreSQL y pueden conservar ofertas anteriores si la sincronización queda vacía.
- Definir la retirada del alta anterior, que admite omitir el consentimiento y
  rechaza la negativa explícita. El alta verificada sí exige aceptación.
