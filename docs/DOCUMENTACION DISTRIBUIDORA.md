DOCUMENTACIÓN BASE PARA EL DESARROLLO DE SOFTWARE - FALTA UN ÍNDICE

INTRODUCCIÓN

Descripción del Dominio

El proyecto se desarrolla dentro del dominio de las distribuidoras mayoristas de bebidas, empresas encargadas de adquirir productos a proveedores y comercializarlos en grandes cantidades a distintos clientes, como comercios, supermercados, bares y otros establecimientos.
El sistema busca centralizar y digitalizar las principales operaciones de la distribuidora, permitiendo gestionar productos, proveedores, clientes, compras, ventas y stock. Además, se contempla el seguimiento de los movimientos de inventario, el control de lotes y fechas de vencimiento, y la gestión de devoluciones de productos por parte de los clientes, indicando el motivo correspondiente. Esta información permitirá facilitar el control de la mercadería y la toma de decisiones.
El dominio también comprende la trazabilidad de las operaciones, permitiendo identificar las acciones realizadas sobre el inventario y los usuarios involucrados. Asimismo, contempla la gestión de usuarios con diferentes niveles de acceso y la integración con servicios externos para incorporar funcionalidades adicionales, como el envío de notificaciones mediante WhatsApp y funcionalidades basadas en códigos de barras.

Objetivos del Proyecto

Desarrollar un sistema web para la gestión integral de una distribuidora mayorista de bebidas, que permita administrar de forma centralizada, segura y trazable sus principales operaciones comerciales y de inventario, facilitando el control de productos, compras, ventas y stock.

Alcance del Producto

El sistema deberá contemplar los siguientes alcances:
- Administración de Productos y Categorías
- Gestión de Proveedores
- Gestión de Clientes
- Administración de Usuarios y Roles
- Gestión de Compras
- Gestión de Ventas
- Gestión y Control de Stock
- Administración de Movimientos de Stock
- Gestión de Lotes y Fechas de Vencimiento
- Gestión de Devoluciones de Clientes
- Gestión de Alertas de Stock Mínimo y Vencimientos
- Registro y Consulta de la Trazabilidad de las Operaciones
- Emisión de Estadísticas y Reportes de Compras, Ventas, Stock
- Envío de Notificaciones mediante WhatsApp
- Integración con Servicios basados en Códigos de Barra

No Contempla:
- Administración de múltiples depósitos y transferencias entre depósitos
- Gestión contable y financiera integral de la empresa
- Facturación electrónica y gestión de comprobantes fiscales
- Gestión de recursos humanos y liquidación de sueldos
- Gestión de vehículos de distribución
- Gestión de procesos de importación o exportación
- Gestión de cuentas corrientes de clientes y proveedores
- Trazabilidad de cambios de estado de compras, ventas y devoluciones

ACTORES / ROLES

| Rol | Descripción | Responsabilidad |
| --- | --- | --- |
| Administrador | Usuario encargado de la administración general del sistema. | Gestionar usuarios y roles, productos, categorías, proveedores y clientes. Consultar compras, ventas, stock, reportes y estadísticas. |
| Vendedor | Usuario encargado de gestionar las operaciones comerciales con los clientes. | Consultar productos y stock, registrar ventas, consultar ventas y gestionar información de clientes. |
| Encargado de Stock | Usuario responsable del control y actualización del inventario, incluyendo la gestión de lotes y fechas de vencimiento de los productos. | Consultar stock, registrar ingresos y egresos, consultar movimientos, gestionar alertas de stock mínimo y vencimiento próximo, y administrar los lotes asociados a los productos indicando número de lote, cantidad y fecha de vencimiento. |
| Encargado de Devolución | Usuario responsable de gestionar y controlar el proceso de devolución de productos por parte de los clientes. | Consultar el estado del producto devuelto y registrar la devolución en el sistema, indicando el motivo y el resultado de la revisión. |

LISTADO DE REQUERIMIENTOS FUNCIONALES

| Nro | Descripción | Módulo |
| --- | --- | --- |
| 1 | El administrador deberá poder registrar, modificar, eliminar y consultar los usuarios del sistema. | Usuarios y roles |
| 2 | El administrador deberá poder asignar roles a los usuarios. | Usuarios y roles |
| 3 | El sistema deberá permitir que los usuarios inicien sesión mediante un nombre de usuario y una contraseña. | Usuarios y roles |
| 4 | El sistema deberá restringir el acceso a las funcionalidades de acuerdo con los permisos asociados al rol del usuario. | Usuarios y roles |
| 5 | El sistema deberá permitir que cualquier usuario autenticado pueda cambiar su propia contraseña. | Usuarios y roles |
| 6 | El administrador deberá poder registrar, modificar, eliminar y consultar los productos del sistema. | Productos y categorías |
| 7 | El administrador deberá poder registrar, modificar, eliminar y consultar las categorías de productos. | Productos y categorías |
| 8 | El sistema deberá permitir consultar la información y el stock disponible de los productos. | Productos y categorías |
| 9 | El sistema deberá permitir identificar productos mediante el escaneo de su código de barras utilizando la cámara del dispositivo. | Proveedores y clientes |
| 10 | El administrador deberá poder registrar, modificar, eliminar y consultar los proveedores del sistema. | Proveedores y clientes |
| 11 | El administrador y el vendedor deberán poder registrar, modificar y consultar los clientes del sistema. Solo el administrador podrá eliminarlos. | Proveedores y clientes |
| 12 | El encargado de stock deberá poder registrar compras asociadas a un proveedor, indicando los productos, cantidades y precios correspondientes. | Compras |
| 13 | El encargado de stock deberá poder consultar la información de los proveedores registrados en el sistema. | Proveedores y clientes |
| 14 | El sistema deberá calcular automáticamente el importe total de las compras y ventas registradas. | Compras / Ventas |
| 15 | El administrador y el encargado de stock deberán poder consultar las compras registradas y su detalle. | Compras |
| 16 | El sistema deberá solicitar confirmación explícita antes de confirmar una compra, una venta o un ajuste de stock. | Compras / Ventas / Stock |
| 17 | Al confirmar una compra, el sistema deberá actualizar automáticamente el stock de los productos correspondientes. | Compras |
| 18 | El sistema deberá registrar los movimientos de stock generados por las compras confirmadas. | Compras |
| 19 | El vendedor deberá poder registrar ventas asociadas a un cliente, indicando los productos, cantidades y precios correspondientes. | Ventas |
| 20 | El administrador, el vendedor y el encargado de stock deberán poder consultar las ventas registradas y su detalle. | Ventas |
| 21 | Antes de confirmar una venta, el sistema deberá verificar la disponibilidad de stock de los productos incluidos. | Ventas |
| 22 | Al confirmar una venta, el sistema deberá actualizar automáticamente el stock de los productos correspondientes. | Ventas |
| 23 | El sistema deberá registrar los movimientos de stock generados por las ventas confirmadas. | Ventas |
| 24 | El encargado de stock deberá poder realizar ajustes de stock, indicando la cantidad y el motivo del ajuste. | Stock |
| 25 | El sistema deberá permitir consultar el historial de movimientos de stock. | Stock |
| 26 | El sistema deberá informar los productos cuyo stock alcance o se encuentre por debajo del mínimo establecido. | Stock |
| 27 | El encargado de stock deberá poder registrar, modificar, eliminar y consultar los lotes asociados a los productos, indicando el número de lote, cantidad y fecha de vencimiento. | Lotes y vencimientos |
| 28 | El sistema deberá informar los productos cuyos lotes se encuentren próximos a vencer. | Lotes y vencimientos |
| 29 | El sistema deberá impedir la venta de productos pertenecientes a lotes vencidos. | Lotes y vencimientos |
| 30 | El sistema deberá priorizar la salida de los productos pertenecientes a los lotes con fecha de vencimiento más próxima, aplicando el criterio FEFO. | Lotes y vencimientos |
| 31 | El encargado de devoluciones deberá poder registrar, modificar y consultar las devoluciones de productos realizadas por los clientes, indicando los productos, cantidad y motivo de la devolución. | Devoluciones |
| 32 | Una vez registrado el resultado de la revisión, el sistema deberá actualizar el stock del producto devuelto según el resultado obtenido: si la devolución es aceptada, el producto deberá reincorporarse al stock disponible; si la devolución es rechazada, el stock no deberá modificarse. En ambos casos, el sistema deberá registrar el movimiento de stock correspondiente. | Devoluciones |
| 33 | El administrador y el encargado de devolución deberán poder consultar las devoluciones registradas y su detalle. | Devoluciones |
| 34 | El encargado de devolución deberá poder consultar las devoluciones en estado pendiente y registrar el resultado de la revisión, indicando el estado final y las observaciones correspondientes. | Devoluciones |
| 35 | El administrador deberá poder consultar reportes de compras, ventas y stock, incluyendo el detalle de operaciones por período, productos con menor stock y movimientos registrados. | Reportes y estadísticas |
| 36 | El administrador deberá poder consultar estadísticas sobre las operaciones realizadas, incluyendo productos más vendidos, facturación por período y ranking de clientes. | Reportes y estadísticas |
| 37 | El sistema deberá enviar automáticamente notificaciones mediante WhatsApp al Encargado de Stock cuando el stock de un producto alcance o caiga por debajo del mínimo establecido, y cuando un lote de productos se encuentre a 7 días o menos de su fecha de vencimiento. | Integración WhatsApp |
| 38 | El sistema deberá registrar, por cada operación que modifique el stock o los precios, el usuario responsable, la fecha y hora, y los valores anteriores y nuevos de los campos modificados. | Trazabilidad |

LISTADO DE REQUERIMIENTOS NO FUNCIONALES

| Nro | Descripción | Categoría ISO 25000 |
| --- | --- | --- |
| 1 | Las contraseñas de los usuarios deberán almacenarse utilizando mecanismos de hash seguro, evitando almacenar las credenciales en texto plano. | Seguridad |
| 2 | El sistema deberá requerir autenticación para acceder a cualquier funcionalidad. El acceso a cada módulo deberá estar restringido según el rol del usuario autenticado. | Seguridad |
| 3 | El sistema deberá garantizar la integridad de la información en operaciones de compra, venta y ajuste de stock, incluso cuando varios usuarios realicen operaciones de forma simultánea. | Rendimiento |
| 4 | Las operaciones habituales del sistema deberán responder en menos de 5 segundos en condiciones normales de uso. | Rendimiento |
| 5 | El sistema deberá procesar la captura y decodificación de un código de barras mediante la cámara en un tiempo no mayor a 3 segundos en condiciones estándar de iluminación. | Rendimiento |
| 6 | El tiempo de respuesta entre el escaneo exitoso del código y la actualización del producto en la pantalla no deberá superar los 2 segundos. | Rendimiento |
| 7 | El sistema deberá garantizar que las operaciones que modifiquen el stock se ejecuten de forma íntegra, evitando inconsistencias entre las compras, ventas, devoluciones, movimientos y existencias. | Fiabilidad e integridad |
| 8 | El sistema deberá realizar copias de seguridad periódicas de la información almacenada. | Fiabilidad e integridad |
| 9 | El sistema deberá permitir recuperar la información ante fallas que provoquen la pérdida o corrupción de los datos. | Fiabilidad e integridad |
| 10 | El sistema deberá estar desarrollado mediante una arquitectura modular que permita modificar o incorporar funcionalidades sin afectar innecesariamente otros módulos. | Mantenibilidad |
| 11 | El código fuente deberá mantener una estructura y convenciones que faciliten su comprensión y mantenimiento. | Mantenibilidad |
| 12 | El sistema deberá proporcionar mensajes claros al usuario cuando una operación se complete correctamente o no pueda realizarse. | Usabilidad |
| 13 | El sistema deberá emitir una respuesta inmediata, auditiva y/o visual, al momento de detectar y procesar correctamente un código de barras. | Usabilidad |
| 14 | El sistema deberá guiar visualmente al usuario en pantalla mostrando el área de encuadre óptima para la captura del código de barras. | Usabilidad |
| 15 | La aplicación web deberá poder utilizarse desde los navegadores web utilizados habitualmente por la organización. | Compatibilidad / Portabilidad |
| 16 | El sistema deberá ser capaz de operar con cámaras de dispositivos móviles estándar sin requerir hardware de lectura dedicado. | Compatibilidad / Portabilidad |

REGLAS DE NEGOCIO

| Nro | Nombre | Descripción |
| --- | --- | --- |
| 1 | Verificación de stock antes de confirmar venta | Si el stock disponible de un producto es menor a la cantidad solicitada, impedir la confirmación de la venta. |
| 2 | Alerta de stock mínimo | Si el inventario de un producto alcanza o cae por debajo del límite mínimo establecido, emitir una alerta en el sistema para el Encargado de Stock. |
| 3 | Prioridad FEFO en salida de stock | Al registrar la salida de productos por una venta, descontar el stock priorizando siempre los lotes con la fecha de vencimiento más próxima. |
| 4 | Notificación por vencimiento próximo | Si un lote de productos se encuentra a 7 días de su fecha de vencimiento, enviar automáticamente una notificación mediante WhatsApp alertando sobre la situación. |
| 5 | Motivo obligatorio en ajuste de stock | Requerir obligatoriamente el registro del motivo del ajuste si el Encargado de Stock realiza una modificación manual en las cantidades del inventario. |
| 6 | Trazabilidad de operaciones | Al ejecutar cualquier operación que modifique el stock o los precios, registrar obligatoriamente el usuario, la fecha, la hora y los valores anteriores y nuevos. Los valores de stock anterior y stock nuevo deben ser calculados automáticamente por el sistema. |
| 7 | Bloqueo de venta de productos vencidos | Impedir la venta de productos pertenecientes a lotes cuya fecha de vencimiento haya sido alcanzada. |
| 8 | Estados de devolución | Las devoluciones podrán tener los estados Pendiente, Aceptada o Rechazada. El estado inicial será Pendiente y una devolución solo podrá pasar de Pendiente a Aceptada o Rechazada. Una vez resuelta, no podrá modificarse. |
| 9 | Consistencia del stock | El stock actual de cada producto debe coincidir con la suma de las cantidades disponibles de todos sus lotes activos. |
| 10 | Actualización automática del stock | Ante una compra, venta, devolución o ajuste, el sistema debe actualizar automáticamente el stock del producto y las cantidades de los lotes correspondientes, manteniendo la consistencia del stock. |
| 11 | Referencia del movimiento | Cada movimiento de stock originado por una operación debe identificar mediante “referencia_id” la operación correspondiente: Venta, Compra o Devolución. Los ajustes no poseen una referencia asociada. |
| 12 | Número de lote | El número de lote debe ser obligatorio y no puede repetirse para un mismo producto. |

LISTADO DE CASOS DE USO
| Nro | Nombre del Caso de Uso | Objetivo | Actor |
| --- | --- | --- | --- |
| 1 | Registrar usuario | Registrar los datos de un nuevo usuario del sistema. | Administrador |
| 2 | Modificar usuario | Modificar los datos permitidos de un usuario registrado. | Administrador |
| 3 | Consultar usuario | Consultar los datos de uno o más usuarios registrados. | Administrador |
| 4 | Eliminar usuario | Eliminar un usuario registrado del sistema. | Administrador |
| 5 | Registrar producto | Registrar los datos de un nuevo producto disponible para la comercialización. | Administrador |
| 6 | Modificar producto | Modificar los datos permitidos de un producto registrado. | Administrador |
| 7 | Consultar producto | Consultar los datos de uno o más productos registrados. | Administrador |
| 8 | Eliminar producto | Eliminar un producto registrado del sistema. | Administrador |
| 9 | Registrar categoría | Registrar los datos de una nueva categoría de productos. | Administrador |
| 10 | Modificar categoría | Modificar los datos permitidos de una categoría registrada. | Administrador |
| 11 | Consultar categoría | Consultar los datos de una o más categorías registradas. | Administrador |
| 12 | Eliminar categoría | Eliminar una categoría registrada del sistema. | Administrador |
| 13 | Registrar proveedor | Registrar los datos de un nuevo proveedor. | Administrador |
| 14 | Modificar proveedor | Modificar los datos permitidos de un proveedor registrado. | Administrador |
| 15 | Consultar proveedor | Consultar los datos de uno o más proveedores registrados. | Administrador / Encargado de Stock |
| 16 | Eliminar proveedor | Eliminar un proveedor registrado del sistema. | Administrador |
| 17 | Registrar cliente | Registrar los datos de un nuevo cliente. | Administrador / Vendedor |
| 18 | Modificar cliente | Modificar los datos permitidos de un cliente registrado. | Administrador |
| 19 | Consultar cliente | Consultar los datos de uno o más clientes registrados. | Administrador |
| 20 | Eliminar cliente | Eliminar un cliente registrado del sistema. | Administrador |
| 21 | Asignar rol a usuario | Asignar un rol y sus permisos correspondientes a un usuario registrado. | Administrador |
| 22 | Consultar compras y detalles | Consultar los datos de una o más compras y el detalle de los productos adquiridos. | Administrador / Encargado de Stock |
| 23 | Consultar ventas y detalles | Consultar los datos de una o más ventas y el detalle de los productos vendidos. | Administrador / Vendedor |
| 24 | Consultar reportes de compras, ventas y stock | Consultar información consolidada sobre compras, ventas y stock mediante reportes. | Administrador |
| 25 | Consultar productos y stock | Consultar los productos registrados y su stock disponible. | Administrador / Vendedor / Encargado de Stock |
| 26 | Consultar estadísticas | Consultar estadísticas relacionadas con las operaciones y el estado del sistema. | Administrador |
| 27 | Registrar venta | Registrar una nueva venta de productos a un cliente. | Vendedor |
| 28 | Registrar confirmación de venta | Registrar la confirmación de una venta previamente registrada. | Vendedor |
| 29 | Registrar cancelación de venta | Registrar la cancelación de una venta previamente registrada. | Vendedor |
| 30 | Registrar compra | Registrar una nueva compra de productos a un proveedor. | Encargado de Stock |
| 31 | Registrar confirmación de compra | Registrar la confirmación de una compra un producto a un cliente | Encargado de Stock |
| 32 | Registrar cancelación de compra | Registrar la cancelación de una compra un producto a un cliente | Encargado de Stock |
| 33 | Registrar lote | Registrar los datos de un nuevo lote de productos. | Encargado de Stock |
| 34 | Modificar lote | Modificar los datos permitidos de un lote registrado. | Encargado de Stock |
| 35 | Consultar lote | Consultar los datos de uno o más lotes registrados. | Encargado de Stock |
| 36 | Eliminar lote | Eliminar un lote registrado del sistema. | Encargado de Stock |
| 37 | Ajustar stock | Ajustar la cantidad de stock disponible de un producto y registrar el movimiento correspondiente. | Encargado de Stock |
| 38 | Consultar alertas de stock mínimo | Consultar las alertas correspondientes a productos cuyo stock se encuentra en el mínimo establecido o por debajo de este. | Encargado de Stock |
| 39 | Consultar alertas de vencimiento próximo | Consultar las alertas correspondientes a lotes de productos próximos a vencer. | Encargado de Stock |
| 40 | Consultar historial de movimientos de stock | Consultar el historial de movimientos de stock registrados para los productos. | Encargado de Stock |
| 41 | Iniciar sesión | Registrar el inicio de una sesión en el sistema por parte de un usuario registrado, validando sus credenciales y permisos. | Usuario |
| 42 | Cerrar sesión | Cerrar una sesión activa en el sistema. | Usuario |
| 43 | Cambiar contraseña | Registrar el cambio de contraseña de un usuario del sistema. | Usuario |
| 44 | Registrar devolución | Registrar una nueva devolución de productos realizada por un cliente. | Encargado de Devolución |
| 45 | Modificar devolución | Modificar los datos permitidos de una devolución registrada. | Encargado de Devolución |
| 46 | Consultar devolución | Consultar los datos de una o más devoluciones registradas. | Encargado de Devolución / Administrador |
| 47 | Registrar resultado de revisión | Registrar el resultado de la revisión de los productos devueltos. | Encargado de Devolución |
