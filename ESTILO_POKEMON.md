# Biblia de estilo «Pokémon DS» para Panem (giro 2026-12-07)

Decisión del dueño: el arte de Panem copia **el estilo** de Pokémon HeartGold/SoulSilver (mapas 2D por
baldosas) con la limpieza de Blanco/Negro. Se copia la *gramática visual*, nunca sus imágenes, sprites, mapas
ni nombres. El Distrito 12 se conserva; el **Distrito 4 (pesca)** es el piloto: si funciona, se rehace el juego.

## 1. Rejilla y escala (lo que más se nota)
- **Baldosa nativa 16×16 px.** Todo vive en esa rejilla: suelo, casas, árboles, objetos, personajes.
- **Un solo tamaño de píxel** en todo el mapa: el arte se hace a resolución nativa y se amplía entero (×3).
  Prohibido mezclar piezas con píxeles más finos o más gordos.
- **Personaje:** fotograma 32×32, figura ≈ 16 px de ancho × 24–28 px de alto (≈ 1,5 baldosas). Cabeza ≈ 40 %
  de la altura (proporción «mini», no cabezón exagerado ni anime).
- **Puerta:** 1 baldosa de ancho y algo más alta que el personaje. **Casa:** 4–6 baldosas de ancho,
  3–4 de alto (≈ 2 de muro + 1–2 de tejado visto desde arriba).
- Pantalla de referencia 256×192 nativos (16 × 12 baldosas): las distancias del mapa se piensan así.

## 2. Perspectiva
- Cenital ¾ «de frente»: los edificios muestran **fachada recta frontal** y el **tejado visto desde arriba**
  en un trapecio corto; nada de vistas isométricas ni de lado. Árboles redondos vistos desde arriba-frente.
- Luz plana desde arriba-izquierda. Sombra solo en una franja corta bajo tejados/árboles y un óvalo bajo
  los personajes. Sin degradados, sin brillos de pintura.

## 3. Color y línea
- **Paleta maestra común** (`paletas/pokeds.png`): colores limpios y saturados, rampas de 3–4 tonos por
  material (tejado, muro, madera, hierba, agua, arena, piedra, piel, pelo). Sin dithering.
- Cada sprite usa ≤ 16 colores. **Contorno oscuro de 1 px** (no negro puro: el tono más oscuro de la rampa).
- Distrito 4: arena clara, agua turquesa, madera de muelle, tejados azul y rojo; lo distópico va en
  detalles (agentes, alambradas, carteles del Capitolio), no en ensuciar la paleta.

## 4. Mapa vivo
- Agua y orilla animadas (3–4 fotogramas), flores y hierba alta que se mecen, humo de chimeneas,
  barcas que se balancean, gaviotas, NPC que pasean con rutinas, puertas que se abren.
- Bordes de mapa cerrados por árboles/acantilados/agua (como las rutas), salidas claras.

## 5. Personajes = editor por piezas (no personajes sueltos)
- Un **cuerpo base** (4 direcciones × 3 fotogramas de marcha: paso-reposo-paso) y capas encima:
  pelo, ojos, ropa de arriba, ropa de abajo, calzado, accesorios; cada capa con variantes y recoloreable.
- Así salen vecinos infinitos y el jugador se crea el suyo. Toda pieza se genera **sobre la misma plantilla**
  para que encaje píxel a píxel.

## 6. Flujo de arte (ComfyUI local)
1. Generar **sobre fondo blanco** (lo que mejor queda), prompt fijo de estilo sin «anime», «chibi»,
   «big eyes» ni artistas; mismo LoRA, DMD2, semillas registradas.
2. `pixelar.py`: quitar el blanco por relleno desde los bordes + máscara, **borrar restos** (solo quedan las
   manchas grandes), reducir a la **rejilla nativa exacta** (caja → moda de color), cuantizar a la paleta
   maestra sin tramado, contorno 1 px, recortar y guardar nativo + vista ×3.
3. Revisión en hoja de contactos junto a piezas aprobadas (misma escala). Lo aprobado se vuelve
   **referencia de estilo** para lo siguiente (coherencia).

## 7. Menús (estructura de HG/SS, arte propio)
- Cajas de texto con marco de 2 colores y fondo claro, texto oscuro, flecha ▼ de «continuar».
- Menú de pausa en columna a la derecha (Diario, Mochila, Mapa, Ficha, Guardar, Opciones).
- Transiciones: fundido a negro al entrar en edificios, cartel de nombre de zona al llegar.
