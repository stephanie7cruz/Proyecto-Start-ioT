# Reservas de la tienda

El CRM informa existencias, pero su feed no identifica qué pedidos ya descontó. Desde V12, al crear un pedido se consulta el feed sin usar la caché Java. Para las referencias con unidades informadas, el checkout bloquea una fila común en la BD hasta confirmar o revertir la transacción. En una segunda consulta bajo READ COMMITTED suma las líneas reservadas de cada referencia. Si se supera el saldo devuelve 422. Los pedidos sin stock informado siguen bajo pedido. El bloqueo serializa las compras con stock entre instancias y queda fuera de la llamada al CRM.

## Antes de activar pagos

- Acordar que la cifra del CRM represente la cuota bruta asignada a la web. Las líneas pagadas, despachadas y entregadas siguen consumiendo cuota. Si la hoja también las descuenta se contará dos veces y hará falta conciliación. Para reponer, aumentar la cuota bruta por las unidades nuevas. Si el CRM mantiene un saldo neto, implementar en su lugar confirmación por pedido y conciliación idempotente antes de activar pagos.
- Conciliar pedidos previos y reintentos abiertos. V12 deja las líneas históricas sin reserva porque se desconoce si ya se descontaron. Evitar instancias antiguas escribiendo durante el cambio.
- WhatsApp, ventas externas y cambios de la hoja no participan en la transacción. Para compartir la misma cuota se necesita reservar en una autoridad común. La tienda puede seguir mostrando datos antiguos hasta refrescar su caché.

## Duración pendiente de decisión

La opción conservadora implementada mantiene la reserva incluso en RECHAZADO porque hay reintentos y referencias pendientes. CANCELADO libera la reserva. No hay temporizador ni flujo nuevo de cancelación. Un abandono puede bloquear unidades indefinidamente. Solo cancelar tras verificar que ninguna referencia puede cobrar. Un evento tardío en un pedido cancelado requiere conciliación manual.

Recomiendo 30 minutos para iniciar el pago, frente a 15 si hay mucha rotación o 60 si predominan pagos lentos. Antes de automatizar la caducidad hay que vencer también las referencias de pago, consultar si hay operaciones en curso, bloquear el pedido al conciliar eventos y exigir nueva reserva al reintentar después del vencimiento. No liberar solo por reloj.
