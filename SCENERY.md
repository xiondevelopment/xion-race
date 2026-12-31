# Xion Race scenery

Serve the repository root over HTTP. The web game caches its scenery locally. External ad images have local fallback artwork. The separately distributed Wi-Fi host retains its own graphics package.

## Xion City in Free Roam

Select **Free roam**, choose **Xion City** and a lighting preset, then pick your vehicle and character. Use **Race circuit** under Location to explore the selected racetrack instead. Direct city links include `?mode=world&map=coast` for daylight, `?mode=world&map=sunset` for sunset and `?mode=world&map=aurora` for night. Add `&bike=2` to start beside the Apex RR. Changing City light reloads the environment and keeps the selected vehicle.

1. **Street network**. Xion City is a separate scene with 81 junctions, 140 road segments and five bridges. Street boundaries and building footprints govern walking and driving. The player can cross plazas and explore the waterfront. Azure Palace has a walkable ground floor. Look for staffed interiors at the civic buildings, hotel and shops.
2. **Districts**. Explore the waterfront wheel, cable bridges, service station, western tunnel, raised railway and cargo port. Building fronts, street fixtures and markings are drawn in batches. The city shares the game's local sky, road and tree assets.
3. **City life**. Traffic follows street loops and signals. Pedestrians walk the pavements. Press **M** or tap the minimap to choose a street or a destination. The GPS, Bay tour and Courier run are optional. Discovery progress is stored in this browser. Slow down under the Volt station canopy to refill nitro.

Use **WASD** or the arrow keys to move, **Shift** to run or boost, **E** to enter or exit a stopped vehicle, **C** to switch between wide and close views on foot or cockpit and chase while driving, and **R** on foot to recall your two vehicles. Drag on the scene to turn and look up or down. Alt-drag orbits the character. On desktop, click the scene with empty hands or press **L** to capture the mouse. Press **L** or **Esc** to release it. Hold the middle mouse button to walk forward. With mouse look active on foot, **A** and **D** sidestep. Faiz can use his teleport power on the same map. Escape closes the map or returns to the main menu. The city runs locally in single-player Free Roam.

### City graphics

The street camera sits closer to walking height and the chase camera pulls back with speed. Wet patches respond to the selected sky and street lighting. Desktop also uses the depth buffer to reflect nearby traffic and buildings. Distant harbour towers and the terraced east bank are scenery outside the street network.

The city loads two local WebP textures created for Xion Race. The nine views in `scenery/interiors.webp` project onto recessed window bays. They give decorative shopfronts and upper floors depth as you move. The four crowns in `scenery/avenue.webp` complement the close 3D woodland meshes. The original glass and tree materials remain available while the new assets load. Both textures are included in the offline cache.

Desktop Free Roam targets one render pixel per CSS pixel up to a 2.3 megapixel budget, with extra resolution when performance allows. Under sustained load it can drop further. Phone presets retain their own resolution limits.

### Azure Palace

Use **M → 10 Azure Palace** to route to North Beach. Open the game with `?mode=world&map=sunset&home=1` to start at the gate. Walk or drive up from either side. The gate stays open while a player vehicle is in the opening. Turn left into the 16-space motor court or walk right to the swimming pool and garden pavilion.

The grand hall leads to the TV room and dining room, with a guest room, family bedrooms, office and washroom beyond. The upper floor and dome are exterior architecture. At the office you can choose the palace as your regular Free Roam starting point or restore Volt station.

Approach Mira, Ayan or Rafiq on foot with empty hands. Use **N** to talk and **O** for the second action, or tap the on-screen buttons. Rafiq can call the family to the entrance. In the TV room you can switch the screen on and off or invite the family to join you. Residents follow local routines and walk around furnishings. Visit counts, conversation progress and your starting location are stored in this browser.

### Old village and family trips

Choose **M → Old village · East road** in Xion City. The drive from Azure Palace is about 5.23 km each way. Follow the blue markers east through Kesar Pass, Amber Dunes, Cedar Forest and Valley Farms. The village is reached by road. The city teleport menu can set the route there.

For the mountain view, take the east road in daylight. Look for **Kesar Lookout** on the left before Amber Dunes. Pull off onto the gravel, stop the car, and walk along the cable railing above the wooded valley. The map marks the lookout in gold. Use **C** to switch between the two walking views. On mobile, **Ultra** enables real-time shadows and bloom. **Normal** reduces distant foliage and rendering cost.

Stop a car at the palace gate or in the motor court. Press **N** or tap **Take family**. Mira and Ayan ride with you, and the GPS suggests Old village if you have no other destination. Press **E** when stopped to get out and explore together. They follow on foot and climb back in when you enter a car. Stop back at Azure Palace and press **N** to drop them off. Switching to a bike sends them home.

The village streets loop around the square. Walk up to a stall north of the well and press **P** to buy food with rupees. Visit the guest house on the north side of the main street, or take a side lane to see the horses.

### Exploring the waterfront

From Volt station, drive north past the Marina Wheel and the twin curved hotel towers. Cross Copper Bridge toward the Art Deco spire. Try the same route at sunset for warmer reflections, or at night for the illuminated bridge rails and shop windows.

The city uses three existing building models from the project root. The Art Deco skyscraper, apartment blocks and old hospital have simpler stand-ins that remain in place while their detailed models load. Keep the three GLB files alongside the game scripts when hosting the web version. The offline cache includes them. Low graphics limits building textures to 512 pixels and draws full tree meshes within 23 metres.

Road wear follows street coordinates across junctions and bridge decks. The glazing combines the selected sky with a shared skyline texture. Desktop ambient occlusion and screen-space reflections use the existing post-processing pipeline.

### Character movement

On foot, press **Space** or tap **Jump**. Your lead foot, arm swing and landing depend on your stride. The four crew members have fitted clothes, idle head turns and facial reactions. Nearby pedestrians can glance at you as they pass.

Press **E** near your vehicle. Your character approaches a door or swings a leg over the bike. Wait for the camera to return to chase view before driving. Brake to a stop and press **E** again to get out. Taking a hit can interrupt the movement. Opening the map pauses it.

### Street vehicles and rival gangs

Streetlights, traffic signals, village posts and vehicles now block walking. Approach a moving vehicle from the front or side and press **E** or tap **Stop**. The driver brakes and waits for nine seconds. Move to a clear door and press **E** again to pull the driver out and get in. Parked vehicles only need one press. The character can walk around a bumper to reach the door.

Taking a street vehicle adds one wanted star. Taking a police vehicle adds two. The new ride fills the active car or bike slot for this Free Roam session. Your saved purchases and showroom selections stay intact.

Press **M** or tap the minimap and select **Harbour Vipers** at South Docks or **Ridge Wolves** by the Old village well. Red marks the Vipers and teal marks the Wolves. Nearby rivals fight for control, regroup and raid again. The minimap tracks each side and the bars above the fighters show their health. Watch from a distance or join the fight with **J** and **K**. Attacking a member can provoke retaliation and bring the police.

### Fighting and police in Xion City

With empty hands, press **J** to strike. Hold it to chain a jab, cross and kick. Hold **K** to guard while facing an attacker. In mouse look, use the left button to strike and hold the right button to guard. On touchscreens, use **Strike** and **Guard**. An officer can block or counter. An attack only connects at the moment of impact, so you can back away during the windup.

Press **V** or tap **Dodge** with empty hands. Hold **A** or **D** as you dodge to choose a side. Without direction input the dodge alternates sides. Time a block or dodge just before a melee hit, then press **J** for a fast counter that bypasses a guard. A dodge does not protect against gunfire. When a pedestrian or officer goes down, the direction and strength of the impact affect the fall.

Gunfire, vehicle strikes and assaults raise a five-star wanted level. A one-star report takes 12 seconds to dispatch, two stars take 9 seconds and higher levels take 7 seconds. Units drive to the last reported location, brake, dismount and issue a warning. The map shows responding patrols. Officers approach on foot and can return fire if you keep a weapon drawn. Holster it with **B** to end the armed response. Break sight and stay away until the search expires. Health recovers away from pursuit. The map pauses the encounter.

Officers have fitted vests, radios, duty belts and boots. Their legs reset when they leave a car or recover from a fall. They can maintain a two-handed grip between shots.

You can surrender with **H**, or tap **Surrender**. Losing all health or staying in a stopped vehicle as the arrest meter fills also leads to detention. After arrest you return to the waterfront.

### Weapons

On foot, press **G** or tap **Weapons** to draw the Kestrel 9. Press again to cycle through the Vela C carbine, Flux SMG, Breaker shotgun, Lynx MR scoped rifle and Warden revolver, then back to empty hands. **B** puts it away. Drag on the scene to aim, use **Z** or right-click for a closer view and tap the scene or press **J** to fire. Hold **J** or the Fire button for automatic fire with the carbine or SMG. The Breaker spreads a shot across nearby targets, the Lynx has a magnified scope and the six-shot Warden has heavier recoil. **T** reloads. Empty magazines refill automatically after the reload animation. Entering a vehicle holsters the weapon. The bike keeps its own mounted controls.

The city uses a fixed rotation of the garage's 14 four-wheel vehicles and five bikes for moving and parked vehicles. Nearby vehicles share their original meshes. Distant copies use lower-detail geometry derived from those same models. Police use a Solaris X with patrol markings and lights. Civilian and officer behavior runs locally and resets when you leave Free Roam.

## Aurora Bay and Chill Mode

Open `?map=aurora&mode=chill` or select **Chill** in the main menu. Choose a car or a bike and select **Start drive**. Press **V** or tap **Cruise** for automatic steering and speed control. Steering, accelerating, braking, drifting or using nitro returns control to you. **C** changes camera and **R** puts you back in the left lane.

The 3.52 km night circuit includes a harbour crossing, the Prism underpass, an elevated railway and a second road through the gardens. Select another track to keep cruising elsewhere, or switch to **Race** on Aurora Bay for a competitive event.

Chill drives have no countdown, rankings, weapons, timed hazards or finish line. The trip meter resets when you restart the drive. The surrounding cars and bikes are simulated locally, with 80 road users on desktop, 60 on mobile and 48 on Low. Traffic is separate from the competitive vehicle roster. The game draws only nearby vehicles.

The city, atmospheric lighting and railway are generated by aurora.js. The instanced traffic, lane following and cruise control are in chill.js. Both scripts are in the offline cache.

## Motorcycles

Choose **Bikes** or open a link with `?bike=1` through `?bike=5` for the Corse V4, Apex RR, Street V, Falcon GP or Carbon ZX. A link selects a preview and preserves the saved garage build. Use **C** or tap **View** to switch to the cockpit. For a night ride, try `?bike=2&map=aurora&mode=chill`.

The five playable motorcycles are built in bikes.js. Each has separate steering, brake, wheel and rider assemblies. The cockpit uses the speed display from game.js. The wheels, carbon weave, decals and disc textures are generated locally. Passing bikes in Chill Mode use lighter instanced models from chill.js.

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

### Faiz and Sujal

Play as **Faiz (1)** or **Sujal (3)**. Open **5 → Faiz & Sujal** to invite your best friend, chat, or take a job. Your friend follows on foot and rides with you in four-wheel vehicles. You can bring Sujal along on the South Docks investigation. Your friend steps away during family trips, flights, cab rides and bike rides, then rejoins you.

- **Sujal’s Cove Villa** has a lounge, kitchen, study, bedroom and indoor pool. Press **P** inside to rest or visit Naina in the kitchen for breakfast.
- **Sujal Customs** earns Sujal ₹50,000 per active minute. Park outside the shop and speak to Kabir at the front desk for a free nitro refill. Both properties are on the city map and phone.
- **Two Keys** and **The Valley Run** alternate. Start at the villa, visit the workshop, then park a car together at South Docks. Finish inside Crown Grand for ₹25,000 each or park in Old village for ₹45,000 each. Use **N** at each stop to confirm the objective. The game saves each checkpoint and credits both bank accounts on completion.
- Starting a delivery pauses the South Docks case. Finish the delivery or choose **Pause job** to reopen the case with **N**. Use **5 → Faiz & Sujal** to return to the delivery.

Run `node tests/partners.cjs` to check the phone, passenger seat, staff services, story checkpoints and payouts.

### Xion City services

Press **P** or tap the bank balance to open the city directory. Choose a destination and follow the GPS. Park outside and walk through the automatic doors. Press **P** near a member of staff or tap their name to use the counter. The indoor map shows staff in gold, your position in cyan and the exit in green. **M** still opens the city map. At South Docks, use **P** within 15 metres of the terminal marker.

- On foot, open **P → My wardrobe → Suits**. Midnight navy, Charcoal and Ivory dinner jacket are free for all four characters. New characters start in navy. Each character keeps their saved outfit. Use **All → Original outfit** to switch back to casual clothes.
- Faiz owns both South Docks terminals and the five-star Crown Grand. The bank credits ₹1,00,000 and ₹30,000 respectively per active minute in Xion City, even while you control another character. Maps, service menus and hidden tabs pause the clock.
- Each character starts with ₹5,000 cash and a separate bank account. The tellers and three ATMs at Xion Bank accept deposits and withdrawals. The vault officer also handles transfers between cash and your account. Purchases spend cash first and draw any remainder from the bank.
- Check in at the Crown Grand reception desk. Walk past the brasserie to the Deluxe suite on the left or the Penthouse on the right. Your booking unlocks that suite until you check out at reception. Visit the host for dinner or speak to your suite attendant for rest and room service.
- Meera Mart sells meals and Kabir Market sells first aid kits. Use supplies from the services panel. At the President’s House, visit the chief of staff for directions and ask President Khan in the rear office to declare Market Day for a 10% discount at both marts. At the Police Station, pay fines at the front desk or request first aid at dispatch.
- Progress is local to the browser. Run `node tests/city-economy.cjs` for transactions and the payout clock. Run `node tests/city-venues.cjs` for walkable paths, staff access, suite locks and camera collision.

## City Airport

- Open **M → City Airport** in Free Roam and take the north waterfront entrance. The [airport start](https://xiondevelopment.github.io/xion-race/?mode=world&map=sunset&airport=1) places you and your vehicles outside the terminal when you enter Xion City.
- Park outside. Press **P** or tap the check-in prompt. Xion Air charges ₹650 at boarding for a round trip to Valley Airfield at Old village. The return ticket stays with your character.
- Clear your wanted level and holster weapons with **B**. Walk up to the centre security arch and wait one second. Continue to the windows and use **P** to board.
- The pilot handles taxi, takeoff and landing. **C** cycles between cinema, chase and wing views. Use **Skip to landing** or **Space** to fast-forward. Press **R** outside arrivals to recall the car and bike.
- The private jet desk sells the Meridian S7 for ₹4,50,000 and the Velour LX for ₹9,50,000 in game currency. Your character can use owned jets at either terminal without a ticket fee. Ownership is saved on this browser.
- The aircraft meshes, liveries, runway markings, terminal fittings and flight paths are built by `airport.js`. Run `node tests/city-airport.cjs` to check both terminal approaches, screening, purchases and flight paths.

