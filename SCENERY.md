# Xion Race scenery

Serve the repository root over HTTP. The web game caches its scenery locally. External ad images have local fallback artwork. The separately distributed Wi-Fi host retains its own graphics package.

## Graphics settings

Desktop uses Ultra. Phones start on Normal. Player settings allow Low, Normal and Ultra. Changing the phone setting reloads the current circuit. The quality setting is saved separately from the garage.

On WebGL 2, desktop uses a multisampled colour buffer, depth-based ambient occlusion, screen-space road reflections, bloom and circuit-specific colour grading. Mobile Ultra uses a single-sample colour buffer, shadows and post-processing with contact masks. Normal and Low use contact masks and dynamic resolution. Use the query parameter `fx=0` to disable post-processing, or `ao=0` to disable both desktop depth effects. The camera only traces reflections against visible surfaces. Large viewing angles and the edge of the screen fade to environment lighting.

Use the right bracket key to cycle through grades, or choose a preset with `?grade=neutral`. The default follows the circuit. Mobile and reduced-motion settings skip the high-speed peripheral blur.

## Vehicle credits

[Car Concept](https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/CarConcept) by Eric Chadwick for Darmstadt Graphics Group GmbH © 2024, based on a public-domain design by Unity Fan. The model is available under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The adapted geometry in `scenery/coupe.glb` was simplified, recentered and grouped by material. The original textures, trademark graphics and emblems are omitted. Xion supplies the materials, wheels, lights, aero parts and driver rigs. Six sports cars share the geometry. The truck, track prototype and bikes keep distinct chassis.

## Asset layout

- `woodland.glb` contains eight original tree and shrub meshes with roots at the origin, normalized height, vertex shading and shared UVs. Meshes are named tree0 through tree7. The game binds `boughs.webp` after import.
- `treeline.webp` contains the same silhouettes in a four-column, two-row atlas. The transition distance includes hysteresis so the trees stay stable around a boundary. Placement is deterministic and avoids roads, stands, buildings, rock outcrops and the sea.
- `crowd.webp` contains seven rows baked from the game's existing 3D spectator models.
- The HDR panoramas are filtered for reflections. Each corresponding WebP is a tone-mapped sky hemisphere aligned to the track lighting.
- `track.webp`, `aggregate.webp` and `wear.webp` supply asphalt colour, OpenGL normals and roughness. Track markings and rubber deposits use separate coordinates.
- `patina.webp` packs weathered asphalt, stone detail and a generated drainage field. The road shader uses the alpha channel of the desktop colour target as a reflection mask.
- `ridge.webp` and `bund.webp` provide the Alpine, Coast and Metro horizons. City towers and bridge details use the procedural texture sets in `materials.js`.

## Material sources

The following [Poly Haven assets](https://polyhaven.com/license) are available under CC0. The game uses resized, converted or repacked versions.

| Use | Original material | Creators |
| --- | --- | --- |
| Daylight | [Kloofendal 48d Partly Cloudy](https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky) | Greg Zaal, Jarod Guest |
| Evening | [Kloppenheim 06](https://polyhaven.com/a/kloppenheim_06_puresky) | Greg Zaal, Jarod Guest |
| Track | [Clean Asphalt](https://polyhaven.com/a/clean_asphalt) | Dimitrios Savva |
| Surface wear | [Asphalt 02](https://polyhaven.com/a/asphalt_02) | Rob Tuytel |
| Aggregate variation | [Asphalt 04](https://polyhaven.com/a/asphalt_04) | Jenelle van Heerden, Sergej Majboroda |
| Mountain horizon | [Alps Field](https://polyhaven.com/a/alps_field) | Andreas Mischok |
| City horizon | [Shanghai Bund](https://polyhaven.com/a/shanghai_bund) | Greg Zaal |
| Ground | [Grass Ground](https://polyhaven.com/a/grass_ground) | Charlotte Baglioni |
| Verge | [Gravelly Sand](https://polyhaven.com/a/gravelly_sand) | Dario Barresi |
| Stone | [Rock Face 03](https://polyhaven.com/a/rock_face_03) | Dario Barresi, Rico Cilliers |
| Bark | [Bark Brown 02](https://polyhaven.com/a/bark_brown_02) | Rob Tuytel |
| Leaf and needle samples | [Island Tree 01](https://polyhaven.com/a/island_tree_01), [Fir Tree 01](https://polyhaven.com/a/fir_tree_01) | Rob Tuytel, Rico Cilliers |

Keep new scenery files in the offline list in sw.js. Increment the cache version when shipping changes.
