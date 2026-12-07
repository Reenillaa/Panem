# Dirección artística de Panem

Documento vinculante para todo recurso gráfico. Si una lámina y este documento discrepan, manda este
documento; si este documento y `Prompt-maestro-Panem.md` discrepan en jugabilidad, manda el prompt maestro.

## 1. Referencias

| Prioridad | Referencia | Qué se toma |
|---|---|---|
| **Principal** | Pokémon HeartGold/SoulSilver, Blanco y Negro, Blanco y Negro 2 (DS) | Perspectiva, lectura de mapas, movimiento por casillas, proporción de sprites, mapa regional conectado |
| **Aprobadas del proyecto** | Láminas `Panem-para-Claude/` (CAMARA-04, DETALLE-04, A1, collages de distrito, ATLAS) | Cámara exacta (CAMARA-04), densidad de detalle (DETALLE-04), protagonista A1, arquitectura y oficios de cada distrito |
| Secundaria (calidad) | Octopath Traveler, Eastward, The Last Night | Iluminación, riqueza de textura, atmósfera. **No** determinan la perspectiva |
| Secundaria (organización) | Stardew Valley | Solo cómo se organizan los escenarios (zonas, caminos, parcelas) |
| Tono | Los Juegos del Hambre | Ambientación adulta, industrial, distópica y cinematográfica |

No se copian sprites, personajes ni mapas de ningún juego: se toma la gramática visual.

## 2. Perspectiva y cámara

- **Cenital ¾ de RPG de DS**: cámara ortográfica alta. De cada edificio se ve el **tejado desde arriba
  (≈45–55 % de su alto)** y una **fachada baja y frontal** con puerta y ventanas. Nada de isométrico,
  nada de vista lateral, sin fugas: las verticales son verticales y las horizontales, horizontales.
- Todo está alineado a la cuadrícula: calles, vallas, escaleras, puertas. Sin diagonales de circulación.
- Los suelos se ven desde arriba (plano). Los objetos con altura muestran su cara frontal y su tapa.
- Geometría de referencia: casas de **CAMARA-04-mapa.png**. Las viñetas de los collages a veces son más
  frontales: para la cámara manda CAMARA-04.

## 3. Escala y resolución

| Concepto | Valor |
|---|---|
| Resolución interna | 960×540 (24×13,5 casillas), escalado entero con píxel nítido |
| Casilla | 40 px de mundo |
| Píxel de arte | **2 px de mundo** (decisión de `PLAN.md`). Toda pieza nueva se genera a la mitad y se amplía ×2 nearest |
| Personaje | 24×32 px de arte → 48×64 de mundo (1 × 1,6 casillas), cabezón: la cabeza ≈ 40 % del alto |
| Casa de trabajadores | 5 casillas de ancho: 100×76 px de arte → 200×152 de mundo |
| Puerta | Hueco visible por encima de la cabeza del personaje |
| Objetos | Barril ≈ 18×22 arte, sacos ≈ 36×28, cajas ≈ 24×22 |

**Escala aprobada (2026-12-07): opción A.** Personajes a su tamaño generado (~26×44 px de mundo, la cabeza a la
altura de la puerta, proporción de Pokémon DS) y edificios a ×2 (casa obrera ≈ 256×184). El A1 actual se sustituye
por la hoja de marcha generada (`prota_ia`). Las huellas de `CASAS` en `src/world/d12.ts` se ajustan a las casas nuevas.

## 3b. Mundo conectado (estructura de Pokémon Blanco y Negro)

Se copia la **estructura**, no el contenido: ni mapas, ni sprites, ni nombres, ni música de Pokémon (es un juego
publicado y no se puede reproducir). Lo que se toma:
- **Distritos = pueblos y ciudades; entre ellos, rutas que se recorren andando.** Nada de saltos por menú: se
  llega caminando. El tren queda como evento de historia y, más adelante, viaje rápido entre lugares ya visitados.
- **Rutas con identidad propia** (1–3 pantallas cada una): caminos de tierra que serpentean, desniveles con
  cornisas de un solo sentido, hierba alta, bosques con claros, ríos con puentes, cuevas y túneles de mina,
  ruinas de antes de Panem, vías abandonadas, zonas raras (escorial humeante, pantano, campo minado vallado).
- **Puestos de control del Capitolio** como «casetas de paso» entre ruta y distrito (agentes, alambrada, focos).
- Carteles de ruta, objetos escondidos, personajes que bloquean el paso hasta cumplir algo, atajos que se abren.
- Mismas reglas de cámara y escala que los distritos; cada ruta usa la paleta del distrito más cercano.

## 4. Luz y sombra

- Luz principal **cálida desde arriba a la izquierda** (atardecer de cosecha por defecto); sombras **frías**
  (violeta/azul grisáceo) hacia abajo a la derecha. Sombra proyectada pegada al pie de cada pieza.
- Puntos de luz con intención: ventanas encendidas, farolas, hornos, focos de vigilancia del Capitolio.
- Sin degradados suaves ni desenfoques: el sombreado es por bandas de la paleta.

## 5. Color

- **Una paleta por distrito**, extraída de su lámina aprobada y apagada hacia el tono adulto
  (`make_palette.py --sat 0.78 --val 0.9`) + negros de contorno cálidos + sombras frías + amarillos de luz.
  Todas las piezas de un distrito se mapean a esa paleta (`--palette`).
- Contorno oscuro **de color** (marrón muy oscuro), no negro puro.
- El Capitolio rompe la paleta con colores saturados y limpios: contraste de desigualdad.

## 6. Arquitectura y tono

- Lugares **habitados y con historia**: desgaste, parches, hollín, tejas rotas, grietas, madera astillada,
  óxido, carteles del Capitolio, vigilancia. Nada de pueblo de postal.
- Cada distrito cambia **trazado, materiales y silueta**, no solo el color.
- **Distrito 9 (cereales)**: casas obreras de revoque crema agrietado con zócalo de piedra y teja terracota
  remendada; silos de chapa con tuberías y óxido; graneros de madera roja descolorida; fábricas de
  procesado con chimeneas; campos de trigo inmensos, caminos de tierra con rodadas y empedrado gastado;
  vallas rotas; estandartes verdes con espiga; vigilantes del Capitolio.

## 7. Personajes

- Proporción chibi DS: cabeza grande, cuerpo corto, silueta legible a 48×64.
- 4 direcciones × (reposo + 3 de marcha). Ropa de trabajo gastada propia del oficio del distrito.
- Vigilantes (agentes de la paz) con uniforme claro, casco y arma: contraste con la población.

## 8. Producción (obligatorio)

1. Todo arte original se genera con **ComfyUI local** mediante la skill `panem-art-director`.
2. Prohibido como arte: sprites dibujados por código, matrices de píxeles, Canvas, SVG, rectángulos o formas
   que representen edificios o personajes, provisionales presentados como definitivos.
3. El código **sí** puede procesar: recortar, quitar fondos, paletizar, escalar, crear atlas y animaciones,
   componer escenas de prueba y renderizar el juego.
4. Consistencia: guía img2img con la lámina aprobada (geometría de CAMARA-04, materiales del collage del
   distrito), paleta común, LoRA pixel-art-xl, semillas registradas en el `.json` de cada pieza.
5. Control de calidad de cada pieza (sección 9) antes de integrarla.
6. Nitidez: reducir siempre ≈÷8 respecto al lienzo SDXL (rejilla nativa del LoRA). Objetos y personajes se
   generan en **hojas** de varias piezas y se separan por código; edificios, uno por lienzo con guía.

## 9. Control de calidad

Una pieza entra al juego solo si responde **sí** a todo:
calidad profesional · perspectiva ¾ correcta · escala correcta respecto a la casilla y al personaje ·
coherente con las demás piezas del distrito (paleta, luz, contorno) · fondo transparente limpio (sin halos ni
restos de suelo) · sin defectos (manchas, objetos fundidos, texto basura, simetrías rotas) · utilizable en el
motor (tamaño múltiplo de la casilla cuando ocupa casillas, pie en el borde inferior, puerta alineada).
Si falla, se corrige o se regenera; que la generación termine no significa que la pieza valga.
