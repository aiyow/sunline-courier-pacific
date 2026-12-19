# Sunline Courier • Tondo, Manila

Open the published game, or serve this directory with a static web server. For local play, run python -m http.server 8080 and open http://localhost:8080. Three.js r128 and cannon-es 0.20.0 are bundled with their licenses. WebGL enables the detailed materials and shadows. The software fallback uses simplified rendering.

## On foot

- Move with WASD or the left stick. Drag to look, tap Shift or Sprint to switch running on or off and use Space or Jump. V or View toggles the camera.
- Tap the weapon display or press Tab. Select a slot or use 1–8 while the menu is open. Q cycles. F fires or strikes, G toggles zoom and R reloads. On touch, hold Fire and drag to track a target, or use Aim and Reload.
- Loadout options are fists, bat, pistol, SMG, shotgun, rifle, RPG and grenade. Magazines refill automatically when empty. Reloads consume finite spare ammunition. Collect duplicate gun drops to resupply. Orange drones respawn. Bystanders flee gunfire. Civilians and gang members chase and punch you if you hit them. Only police NPCs carry guns. Knockdowns are temporary. Mira is protected.
- Meet Mira at Liga Court. Return after each job. Complete First light, Lost parcels and Express run. Follow the yellow marker.

## Driving

The cyan minimap dots mark vehicles you can enter with E or the translucent center prompt. The blue coupe and jeepney are parked on the west side of Liga Court, the tricycle to the south, the motorcycle to the north, and the sedan and van to the east. Traffic follows routes until you take control. The other cars move when struck.

Push forward or back and steer diagonally. Hold Space to brake gradually, Shift boosts and H sounds the horn. On mobile use Brake, Boost and Horn. Press E or Exit to leave. Damage limits top speed. Exit a disabled vehicle and select Repair, then enter it again. The chassis use constrained planar rigid bodies with engine force, lateral grip and collision impulses. They stay upright.

## Saves

The existing sunline.pacific.v2 browser save stores mission progress, ammunition, health, armor, score, vehicle condition and location. Older Blaster ammunition maps to the SMG. Vehicles resume stationary. Reload and choose Resume on the same site and browser. Local copies have separate storage. Clearing browser data removes the save.

## Source

- js/city.js, surfaces.js, setup.js and software.js build and render the world.
- js/characters.js, movement.js, citizens.js and crowd.js handle characters and animation.
- js/coupe.js, garage.js, vehicle.js and traffic.js manage models and physics.
- js/combat.js handles the inventory and attacks.
- js/controls.js, camera.js, hud.js, intro.js, missions.js, audio.js, save.js and loop.js run the game.

## Part 3

M or the minimap opens the city map. Tap to set a pink waypoint. Escape or the pause button opens Cheats. Spawn moves the selected vehicle to an open spot near you. Teleport uses the closest safe spot it can find. Cheat toggles persist until you use Reset cheats.

Mira now offers eight timed jobs. Following Express run, tail the marked car, recover the market ledger, defend the court, drive through the port gates and take the manifest to the pier. Yellow markers show objectives. If you run out of time, return to Mira.

Hold Strike for alternating hooks. Slots 7 and 8 equip the RPG and grenade. Explosions can damage you too. Destroyed buildings and props stay cleared in the browser save. Traffic returns after a delay. Roads, ground, mission markers and Mira stay in place. js/destruction.js handles impacts and debris. js/dispatch.js handles police, map and cheats. All sound is generated in js/audio.js.

## Streets update

Use ⛶ at the start, beside the minimap or in Pause. Some embedded browsers deny fullscreen. Try opening the game directly in Android Chrome. The web app manifest requests landscape fullscreen when launched as an installed app. Saves are specific to the browser and site.

The 396 × 396 map adds Baywalk parkland, an outer road loop, sidewalks, zebra crossings and open yards. Cars yield at crossings. A fast impact can knock a pedestrian down. Jump while moving toward a vehicle to land on its roof, then walk off or jump again. Destroyed structures leave solid chunks. The save recreates those piles when you resume.

The new modules are js/contact.js for vehicle contacts and roof support, js/rubble.js for solid debris, and js/fullscreen.js for display controls.

## Traffic and combat update

Approach any of the 16 traffic vehicles and use Enter or E. It becomes a drivable city sedan or van and stays parked after you exit. Taking the marked car during Shadow lane ends that attempt. There are also six original vehicles and four police cars. Each vehicle has a dynamic chassis and a saved location.

The city has 80 roaming NPCs plus Mira. Use Greet or E near a calm pedestrian. NPCs keep personal space and can fight back. Move away during a swing to dodge. The police response caps at six stars. A knockout triggers the WASTED screen, followed by a return to Liga Court.

Pause opens Settings and Cheats. Settings controls look sensitivity, audio volume, mobile button size, aim assist and stylized blood effects. Reset cheats turns off the persistent modifiers and clears the wanted level.

Fullscreen requests a landscape lock. On phones where the browser denies the lock, the game rotates its play area and controls together. Browser bars may stay visible in embedded views.

## Pursuit update

Only the person you injure retaliates in free roam. Nearby pedestrians can flee. Mira stays protected and the court defense mission still has its assigned opponents. A nonlethal hit never adds a star. The first death seen by an officer within 22 meters starts a one-star response. Officers automatically report a fallen colleague. Police only fire during a pursuit involving a reported firearm kill. Punches, bats, vehicle impacts and explosions do not authorize police gunfire.

Additional stars take at least 10 seconds each. Three reported deaths qualify for two stars and six qualify for three. Four stars require eight reports including three officers. Six officer deaths qualify for five stars. Ten officer deaths in the same pursuit qualify for six. At maximum alert four marked cars and up to ten officers pursue you. The first star fades after a minute without a new report, then one every 32 seconds. Clearing wanted resets the incident. The Cheats slider can manually override the level.

Older campaign and vehicle saves are preserved. Old hit-based stars are cleared once on upgrade. New saves retain the active incident. Sprint stays on after lifting your finger, including when you open the map. In a vehicle, Boost remains a hold control. Hold Brake or Space to progressively slow down.
