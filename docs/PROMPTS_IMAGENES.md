# Imágenes del inicio: dónde reemplazar y con qué prompt

**Fecha:** 22 nov 2026. Las fotos actuales están en `frontend/src/app/features/personaliza/fotos.ts`. Vienen de dos fuentes:
- **Unsplash:** licencia gratuita, no exige crédito.
- **Wikimedia Commons:** el crédito se muestra en la foto.

**Para reemplazar una foto:** cambia el `src` de su entrada, por ejemplo `u_logistica`, por tu imagen de 1600×900. Puede venir de Cloudinary o de `frontend/public/img/`.

**Reglas para todas las escenas:**
- Personas latinas y contexto colombiano.
- Luz natural y cálida.
- Sin marcas ni logos legibles y sin texto en pantallas o paredes.
- Formato 16:9, 1600×900.
- La acción ocupa el tercio central de la imagen, porque arriba van chips de estado y abajo el titular.

| Escena (clave en fotos.ts) | Por qué reemplazarla | Prompt |
|---|---|---|
| `u_logistica`: operador logístico | El mapa de la pared tiene texto en árabe | «Operador logístico colombiano de unos 35 años sentado frente a dos monitores con un mapa de rutas de camiones y puntos de entrega en Bogotá, auriculares puestos, oficina moderna con luz de tarde, enfoque en su cara concentrada y las pantallas, fotografía realista, 16:9» |
| `u_inseguro`: mundo inseguro | Funciona, pero no es Colombia | «Mujer colombiana de noche junto a su carro en un parqueadero abierto mal iluminado, mirando a los lados con preocupación, niebla ligera, luces de la calle, tonos fríos azulados, fotografía realista cinematográfica, 16:9» |
| `u_hogar`: hogar bajo control | No se ve el celular | «Mamá colombiana en la sala de su casa con el celular en la mano viendo la cámara de la entrada, su hija de 7 años y un perro a su lado en el sofá, luz cálida de tarde, ambiente tranquilo, fotografía realista, 16:9» |
| `u_ruta`: empresa con equipo en ruta | Genérica | «Supervisora comercial colombiana en una oficina mirando en una tablet el mapa con la ruta de sus vendedores TAT, con puntos verdes de visitas cumplidas, fotografía realista, 16:9» |
| `u_vendedoras`: vendedores TAT y mercaderistas | Bien, pero no es una tienda de barrio | «Mercaderista colombiano con uniforme y morral organizando productos en la estantería de una tienda de barrio, celular en el bolsillo, luz natural, fotografía realista, 4:5» |
| `u_domiciliario`: domiciliario | Bien; se puede localizar | «Domiciliario colombiano en moto con su caja térmica en una calle de Medellín de día, fotografía realista en movimiento, 4:5» |
| `u_perro`: perro suelto en la finca | Bien | «Perro criollo corriendo suelto en un potrero de una finca cafetera colombiana con un collar GPS visible, luz dorada, fotografía realista, 4:5» |
| `u_finca`: finca vigilada | Se pueden mostrar los sensores | «Finca ganadera colombiana al atardecer con un sensor de movimiento y una cámara solar instalados en un poste junto al corral, fotografía realista, 4:5» |
| `u_casa`: ver llegar a tus hijos | La puerta es de otro país | «Dos niños colombianos con uniforme escolar llegando a la puerta de su casa con cerradura electrónica y teleportero, fotografía realista, 4:5» |

## Mundo inseguro (banner del inicio) — reemplazo de la foto del vidrio roto
Hoy: Unsplash 1751152110851 (asiento con vidrios). Ideal, generada con IA, 16:9, de día:
> Fotografía realista a plena luz del día en un barrio residencial colombiano (Bogotá o Medellín): un hombre con gorra y chaqueta oscura rompe con una herramienta la ventana del conductor de una camioneta SUV blanca estacionada frente a una casa de dos pisos con reja; vidrios saltando, luz de mediodía clara y brillante, colores naturales, sin oscurecer, lente 35 mm, nitidez alta, sin texto ni logos, sin rostro identificable.
Variante casa: el mismo hombre forzando con una barra la puerta de una casa de clase media, de día, con la reja abierta.
