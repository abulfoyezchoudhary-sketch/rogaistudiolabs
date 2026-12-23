/*
 * RivalFX Studio v1.0.0 — 350+ Pro Effects, Graph Editor & Universal .FFX/.XML/.AEP Importer
 * Compatible with Adobe After Effects (CC 2015–2025+) & EffectCraft
 * Install in AE: Copy to Scripts/ScriptUI Panels/ -> Window -> RivalFX Studio.jsx
 * Install in EffectCraft: File -> Scripts -> Install ScriptUI Panel... -> Window -> RivalFX Studio.jsx
 */
(function rivalFXStudio(thisObj) {
  var PLUGIN_NAME = "RivalFX Studio";
  var PLUGIN_VER = "1.0.0";
  var SETTINGS_SEC = "RivalFX_Studio_v1";
  var LIB_KEY = "importedLibrary";

  var CATEGORIES = ["All","Camera & Blur FX","Color Grading & CC","Deep Glow & Neon","Glitch & Distortion","Graph Curves","Shakes & Impacts","Text & Captions","Twixtor & Time","Zooms & Transitions"];
  var EFFECTS = [{"id":"sha_001","name":"Heavy Anime Impact Shake","category":"Shakes & Impacts","tag":"AMV","desc":"Hard decaying XY punch with Motion Tile edges","ops":[{"op":"effect","match":"ADBE Tile","name":"Motion Tile","params":{"Output Width":160,"Output Height":160,"Mirror Edges":1}},{"op":"expr","prop":"Position","code":"var t=time-inPoint; var d=Math.exp(-t/0.35); wiggle(14,48*d);"}]},{"id":"sha_002","name":"Subtle Handheld Camera","category":"Shakes & Impacts","tag":"YouTube","desc":"Organic documentary handheld micro-drift","ops":[{"op":"expr","prop":"Position","code":"wiggle(1.2,12);"}]},{"id":"sha_003","name":"Aggressive Bass Thump","category":"Shakes & Impacts","tag":"Edit","desc":"Sharp low-frequency bass hit on beat","ops":[{"op":"effect","match":"ADBE Tile","name":"Motion Tile","params":{"Output Width":160,"Output Height":160,"Mirror Edges":1}},{"op":"expr","prop":"Position","code":"var t=time-inPoint; var d=Math.exp(-t/0.28); wiggle(18,65*d);"}]},{"id":"sha_004","name":"Earthquake Rumble","category":"Shakes & Impacts","tag":"Cinema","desc":"Continuous intense seismic camera rattle","ops":[{"op":"effect","match":"ADBE Tile","name":"Motion Tile","params":{"Output Width":160,"Output Height":160,"Mirror Edges":1}},{"op":"expr","prop":"Position","code":"wiggle(22,32);"}]},{"id":"sha_005","name":"Horizontal Whip Shake X","category":"Shakes & Impacts","tag":"AMV","desc":"Pure X-axis directional slam shake","ops":[{"op":"effect","match":"ADBE Tile","name":"Motion Tile","params":{"Output Width":160,"Output Height":160,"Mirror Edges":1}},{"op":"expr","prop":"Position","code":"var t=time-inPoint; var d=Math.exp(-t/0.3); var w=wiggle(16,80*d); [w[0], value[1]];"}]},{"id":"sha_006","name":"Vertical Slam Shake Y","category":"Shakes & Impacts","tag":"AMV","desc":"Pure Y-axis vertical drop hit","ops":[{"op":"effect","match":"ADBE Tile","name":"Motion Tile","params":{"Output Width":160,"Output Height":160,"Mirror Edges":1}},{"op":"expr","prop":"Position","code":"var t=time-inPoint; var d=Math.exp(-t/0.3); var w=wiggle(16,80*d); [value[0], w[1]];"}]},{"id":"sha_007","name":"Micro Jitter Nervous","category":"Shakes & Impacts","tag":"Horror","desc":"High-frequency tight nervous tremor","ops":[{"op":"expr","prop":"Position","code":"wiggle(32,7);"}]},{"id":"sha_008","name":"Smooth Floating Drift","category":"Shakes & Impacts","tag":"Vlog","desc":"Gentle weightless cinema camera float","ops":[{"op":"expr","prop":"Position","code":"wiggle(0.6,18);"}]},{"id":"sha_009","name":"Punch-In Zoom Hit","category":"Shakes & Impacts","tag":"Edit","desc":"Quick 118% scale punch with shake decay","ops":[{"op":"effect","match":"ADBE Tile","name":"Motion Tile","params":{"Output Width":160,"Output Height":160,"Mirror Edges":1}},{"op":"expr","prop":"Scale","code":"var t=time-inPoint; var d=Math.exp(-t/0.25); var s=wiggle(12,30*d); [s[0], s[0]];"}]},{"id":"sha_010","name":"Twitch RGB Impact","category":"Shakes & Impacts","tag":"AMV","desc":"Hard shake + chromatic RGB split flash","ops":[{"op":"effect","match":"ADBE Tile","name":"Motion Tile","params":{"Output Width":160,"Output Height":160,"Mirror Edges":1}},{"op":"expr","prop":"Position","code":"var t=time-inPoint; var d=Math.exp(-t/0.3); wiggle(16,45*d);"},{"op":"effect","match":"ADBE Shift Channels","name":"RGB Split Base","params":{}},{"op":"effect","match":"ADBE Optics Compensation","name":"Edge Chromatic","params":{"Field Of View (FOV)":22,"Reverse Lens Distortion":1}}]},{"id":"sha_011","name":"Rotational Tilt Shake","category":"Shakes & Impacts","tag":"Edit","desc":"Angular Dutch-angle snap wobble","ops":[{"op":"effect","match":"ADBE Tile","name":"Motion Tile","params":{"Output Width":160,"Output Height":160,"Mirror Edges":1}},{"op":"expr","prop":"Rotation","code":"var t=time-inPoint; var d=Math.exp(-t/0.35); wiggle(10,14*d);"}]},{"id":"sha_012","name":"Sniper Recoil Kick","category":"Shakes & Impacts","tag":"Gaming","desc":"Sharp upward kickback with smooth recovery","ops":[{"op":"effect","match":"ADBE Tile","name":"Motion Tile","params":{"Output Width":160,"Output Height":160,"Mirror Edges":1}},{"op":"expr","prop":"Position","code":"var t=time-inPoint; var d=Math.exp(-t/0.22); var w=wiggle(15,55*d); [value[0], w[1]];"}]},{"id":"sha_013","name":"Explosion Shockwave","category":"Shakes & Impacts","tag":"VFX","desc":"Massive blast rattle + radial blur burst","ops":[{"op":"effect","match":"ADBE Tile","name":"Motion Tile","params":{"Output Width":160,"Output Height":160,"Mirror Edges":1}},{"op":"expr","prop":"Position","code":"var t=time-inPoint; var d=Math.exp(-t/0.55); wiggle(24,90*d);"},{"op":"effect","match":"CC Radial Fast Blur","name":"Shockwave Blur","params":{"Amount":45}}]},{"id":"sha_014","name":"Documentary Tension Shake","category":"Shakes & Impacts","tag":"Doc","desc":"Controlled tense handheld for crime/mystery docs","ops":[{"op":"expr","prop":"Position","code":"wiggle(2.4,9);"}]},{"id":"sha_015","name":"Anime Fight Clash","category":"Shakes & Impacts","tag":"AMV","desc":"Extreme 20Hz clash tremor with mirror edges","ops":[{"op":"effect","match":"ADBE Tile","name":"Motion Tile","params":{"Output Width":160,"Output Height":160,"Mirror Edges":1}},{"op":"expr","prop":"Position","code":"var t=time-inPoint; var d=Math.exp(-t/0.4); wiggle(20,72*d);"}]},{"id":"sha_016","name":"Beat Drop Bounce","category":"Shakes & Impacts","tag":"Music","desc":"Rhythmic vertical bounce synced to beat","ops":[{"op":"effect","match":"ADBE Tile","name":"Motion Tile","params":{"Output Width":160,"Output Height":160,"Mirror Edges":1}},{"op":"expr","prop":"Position","code":"var t=time-inPoint; var d=Math.exp(-t/0.32); var w=wiggle(8,42*d); [value[0], w[1]];"}]},{"id":"sha_017","name":"Car Engine Vibration","category":"Shakes & Impacts","tag":"VFX","desc":"Steady mechanical dashboard hum","ops":[{"op":"expr","prop":"Position","code":"wiggle(28,4);"}]},{"id":"sha_018","name":"Footstep Heavy Stomp","category":"Shakes & Impacts","tag":"Cinema","desc":"Short heavy downward thud","ops":[{"op":"effect","match":"ADBE Tile","name":"Motion Tile","params":{"Output Width":160,"Output Height":160,"Mirror Edges":1}},{"op":"expr","prop":"Position","code":"var t=time-inPoint; var d=Math.exp(-t/0.2); var w=wiggle(12,40*d); [value[0], w[1]];"}]},{"id":"sha_019","name":"Glitch Stutter Shake","category":"Shakes & Impacts","tag":"Glitch","desc":"Stepped posterized 12fps erratic jolt","ops":[{"op":"effect","match":"ADBE Tile","name":"Motion Tile","params":{"Output Width":160,"Output Height":160,"Mirror Edges":1}},{"op":"expr","prop":"Position","code":"posterizeTime(12); wiggle(18,38);"}]},{"id":"sha_020","name":"Soft Music Sway","category":"Shakes & Impacts","tag":"Music","desc":"Slow melodic side-to-side sway","ops":[{"op":"expr","prop":"Position","code":"var w=wiggle(0.9,24); [w[0], value[1]];"}]},{"id":"sha_021","name":"Whip Hit Left-Right","category":"Shakes & Impacts","tag":"AMV","desc":"High-velocity horizontal recoil","ops":[{"op":"effect","match":"ADBE Tile","name":"Motion Tile","params":{"Output Width":160,"Output Height":160,"Mirror Edges":1}},{"op":"expr","prop":"Position","code":"var t=time-inPoint; var d=Math.exp(-t/0.28); var w=wiggle(14,95*d); [w[0], value[1]];"}]},{"id":"sha_022","name":"Whip Hit Up-Down","category":"Shakes & Impacts","tag":"AMV","desc":"High-velocity vertical recoil","ops":[{"op":"effect","match":"ADBE Tile","name":"Motion Tile","params":{"Output Width":160,"Output Height":160,"Mirror Edges":1}},{"op":"expr","prop":"Position","code":"var t=time-inPoint; var d=Math.exp(-t/0.28); var w=wiggle(14,95*d); [value[0], w[1]];"}]},{"id":"sha_023","name":"Subtle Zoom Breathe","category":"Shakes & Impacts","tag":"YouTube","desc":"Gentle 2% breathing scale motion","ops":[{"op":"expr","prop":"Scale","code":"var s=wiggle(0.5,3); [s[0], s[0]];"}]},{"id":"sha_024","name":"Hard Cut Pop Shake","category":"Shakes & Impacts","tag":"YouTube","desc":"Crisp 0.18s impact pop for talking-head cuts","ops":[{"op":"effect","match":"ADBE Tile","name":"Motion Tile","params":{"Output Width":160,"Output Height":160,"Mirror Edges":1}},{"op":"expr","prop":"Position","code":"var t=time-inPoint; var d=Math.exp(-t/0.18); wiggle(14,24*d);"}]},{"id":"sha_025","name":"Horror Panic Handheld","category":"Shakes & Impacts","tag":"Horror","desc":"Erratic shaky-cam chase energy","ops":[{"op":"effect","match":"ADBE Tile","name":"Motion Tile","params":{"Output Width":160,"Output Height":160,"Mirror Edges":1}},{"op":"expr","prop":"Position","code":"wiggle(7.5,28);"}]},{"id":"sha_026","name":"3D Depth Camera Shake","category":"Shakes & Impacts","tag":"Edit","desc":"Combined XY + Scale + Rotation impact","ops":[{"op":"effect","match":"ADBE Tile","name":"Motion Tile","params":{"Output Width":160,"Output Height":160,"Mirror Edges":1}},{"op":"expr","prop":"Position","code":"var t=time-inPoint; var d=Math.exp(-t/0.35); wiggle(13,35*d);"},{"op":"expr","prop":"Rotation","code":"var t=time-inPoint; var d=Math.exp(-t/0.35); wiggle(13,6*d);"},{"op":"expr","prop":"Scale","code":"var t=time-inPoint; var d=Math.exp(-t/0.35); var s=value[0]+14*d; [s, s];"}]},{"id":"sha_027","name":"Thunderbolt Snap","category":"Shakes & Impacts","tag":"VFX","desc":"Ultra-fast 0.15s flash + violent jolt","ops":[{"op":"effect","match":"ADBE Tile","name":"Motion Tile","params":{"Output Width":160,"Output Height":160,"Mirror Edges":1}},{"op":"expr","prop":"Position","code":"var t=time-inPoint; var d=Math.exp(-t/0.15); wiggle(25,85*d);"},{"op":"effect","match":"ADBE Exposure2","name":"Impact Flash","params":{"Exposure":2.2}}]},{"id":"sha_028","name":"Meme Bass Boost Shake","category":"Shakes & Impacts","tag":"Meme","desc":"Over-the-top distorted bass-boost wobble","ops":[{"op":"effect","match":"ADBE Tile","name":"Motion Tile","params":{"Output Width":160,"Output Height":160,"Mirror Edges":1}},{"op":"expr","prop":"Rotation","code":"wiggle(26,60);"}]},{"id":"sha_029","name":"Crisp Transition Hit","category":"Shakes & Impacts","tag":"Edit","desc":"Clean 0.25s post-cut settle shake","ops":[{"op":"effect","match":"ADBE Tile","name":"Motion Tile","params":{"Output Width":160,"Output Height":160,"Mirror Edges":1}},{"op":"expr","prop":"Position","code":"var t=time-inPoint; var d=Math.exp(-t/0.25); wiggle(11,32*d);"}]},{"id":"sha_030","name":"Hyper Fast Micro-Buzz","category":"Shakes & Impacts","tag":"Gaming","desc":"Ultra-tight 40Hz adrenaline buzz","ops":[{"op":"expr","prop":"Position","code":"wiggle(40,6);"}]},{"id":"sha_031","name":"Slow Cinematic Pan Drift","category":"Shakes & Impacts","tag":"Cinema","desc":"Almost imperceptible 0.4Hz tripod drift","ops":[{"op":"expr","prop":"Position","code":"wiggle(0.4,10);"}]},{"id":"sha_032","name":"Diagonal Slash Hit","category":"Shakes & Impacts","tag":"AMV","desc":"45-degree diagonal sword-clash jolt","ops":[{"op":"effect","match":"ADBE Tile","name":"Motion Tile","params":{"Output Width":160,"Output Height":160,"Mirror Edges":1}},{"op":"expr","prop":"Position","code":"var t=time-inPoint; var d=Math.exp(-t/0.26); wiggle(16,65*d);"}]},{"id":"sha_033","name":"Heartbeat Pulse Shake","category":"Shakes & Impacts","tag":"Doc","desc":"Rhythmic 1.2Hz pulse scale + slight bump","ops":[{"op":"expr","prop":"Scale","code":"var s=wiggle(1.2,6); [s[0], s[0]];"}]},{"id":"sha_034","name":"Turbo Shake Continuous","category":"Shakes & Impacts","tag":"AMV","desc":"Relentless high-energy edit shake","ops":[{"op":"effect","match":"ADBE Tile","name":"Motion Tile","params":{"Output Width":160,"Output Height":160,"Mirror Edges":1}},{"op":"expr","prop":"Position","code":"wiggle(15,28);"}]},{"id":"sha_035","name":"Gentle Interview Float","category":"Shakes & Impacts","tag":"YouTube","desc":"Clean 4K crop-safe subtle movement","ops":[{"op":"expr","prop":"Position","code":"wiggle(0.7,7);"}]},{"id":"sha_036","name":"Double Tap Impact","category":"Shakes & Impacts","tag":"Edit","desc":"Two-stage punchy impact tremor","ops":[{"op":"effect","match":"ADBE Tile","name":"Motion Tile","params":{"Output Width":160,"Output Height":160,"Mirror Edges":1}},{"op":"expr","prop":"Position","code":"var t=time-inPoint; var d=Math.exp(-t/0.38); wiggle(19,52*d);"}]},{"id":"sha_037","name":"Rumble Low-End","category":"Shakes & Impacts","tag":"Cinema","desc":"Deep sub-bass camera vibration","ops":[{"op":"effect","match":"ADBE Tile","name":"Motion Tile","params":{"Output Width":160,"Output Height":160,"Mirror Edges":1}},{"op":"expr","prop":"Position","code":"var t=time-inPoint; var d=Math.exp(-t/0.5); wiggle(9,22*d);"}]},{"id":"sha_038","name":"Snap Rotate Left Hit","category":"Shakes & Impacts","tag":"AMV","desc":"Quick -8 deg tilt snap with decay","ops":[{"op":"effect","match":"ADBE Tile","name":"Motion Tile","params":{"Output Width":160,"Output Height":160,"Mirror Edges":1}},{"op":"expr","prop":"Rotation","code":"var t=time-inPoint; var d=Math.exp(-t/0.28); wiggle(11,10*d);"}]},{"id":"sha_039","name":"Snap Rotate Right Hit","category":"Shakes & Impacts","tag":"AMV","desc":"Quick +8 deg tilt snap with decay","ops":[{"op":"effect","match":"ADBE Tile","name":"Motion Tile","params":{"Output Width":160,"Output Height":160,"Mirror Edges":1}},{"op":"expr","prop":"Rotation","code":"var t=time-inPoint; var d=Math.exp(-t/0.28); wiggle(11,10*d);"}]},{"id":"sha_040","name":"Extreme Chaos Earthquake","category":"Shakes & Impacts","tag":"VFX","desc":"Maximum-amplitude disaster shake","ops":[{"op":"effect","match":"ADBE Tile","name":"Motion Tile","params":{"Output Width":160,"Output Height":160,"Mirror Edges":1}},{"op":"expr","prop":"Position","code":"var t=time-inPoint; var d=Math.exp(-t/0.65); wiggle(28,110*d);"},{"op":"expr","prop":"Rotation","code":"var t=time-inPoint; var d=Math.exp(-t/0.65); wiggle(28,6*d);"},{"op":"expr","prop":"Scale","code":"var t=time-inPoint; var d=Math.exp(-t/0.65); var s=value[0]+14*d; [s, s];"}]},{"id":"twi_041","name":"Twixtor Style Smooth 25% Slow-Mo","category":"Twixtor & Time","tag":"Twixtor","desc":"Optical-flow smooth 0.25x slow motion","ops":[{"op":"timeremap","mode":"slowmo","speed":0.25}]},{"id":"twi_042","name":"Twixtor Style Ultra 10% Slow-Mo","category":"Twixtor & Time","tag":"Twixtor","desc":"Extreme 0.10x anime/sports super slow-mo","ops":[{"op":"timeremap","mode":"slowmo","speed":0.1}]},{"id":"twi_043","name":"Twixtor Style 50% Half-Speed","category":"Twixtor & Time","tag":"Twixtor","desc":"Clean cinematic 0.50x slow motion","ops":[{"op":"timeremap","mode":"slowmo","speed":0.5}]},{"id":"twi_044","name":"Twixtor Velocity 300% -> 20% Ramp","category":"Twixtor & Time","tag":"AMV","desc":"Fast burst slamming into buttery slow-mo","ops":[{"op":"timeremap","mode":"velocity","speed":3.0}]},{"id":"twi_045","name":"Twixtor Velocity 20% -> 300% Out","category":"Twixtor & Time","tag":"AMV","desc":"Slow build accelerating into whip exit","ops":[{"op":"timeremap","mode":"ramp_out","speed":3.0}]},{"id":"twi_046","name":"Anime Beat-Sync Velocity Pulse","category":"Twixtor & Time","tag":"AMV","desc":"Fast-slow-fast velocity curve for edits","ops":[{"op":"timeremap","mode":"beat","speed":2.5}]},{"id":"twi_047","name":"Speed Ramp 400% Hyper-Burst","category":"Twixtor & Time","tag":"Edit","desc":"High-energy 4x speed surge","ops":[{"op":"timeremap","mode":"velocity","speed":4.0}]},{"id":"twi_048","name":"Speed Ramp 200% Montage","category":"Twixtor & Time","tag":"YouTube","desc":"Clean 2x montage speed-up ramp","ops":[{"op":"timeremap","mode":"velocity","speed":2.0}]},{"id":"twi_049","name":"Reverse Velocity Flashback","category":"Twixtor & Time","tag":"Edit","desc":"Smooth reverse playback with time-remap","ops":[{"op":"timeremap","mode":"reverse","speed":-1.0}]},{"id":"twi_050","name":"Freeze Frame Hold 1.0s","category":"Twixtor & Time","tag":"YouTube","desc":"Instant freeze frame at current playhead","ops":[{"op":"timeremap","mode":"freeze","speed":0.0}]},{"id":"twi_051","name":"Anime 12fps Stop-Motion Look","category":"Twixtor & Time","tag":"Anime","desc":"Classic anime on-twos 12fps posterize","ops":[{"op":"effect","match":"ADBE Posterize Time","name":"Posterize Time","params":{"Frame Rate":12}}]},{"id":"twi_052","name":"Spider-Verse 8fps Stylized","category":"Twixtor & Time","tag":"Anime","desc":"Chunky comic-book 8fps motion cadence","ops":[{"op":"effect","match":"ADBE Posterize Time","name":"Posterize Time","params":{"Frame Rate":8}}]},{"id":"twi_053","name":"Choppy 6fps Glitch Cadence","category":"Twixtor & Time","tag":"Glitch","desc":"Stuttering 6fps dramatic slow-stutter","ops":[{"op":"effect","match":"ADBE Posterize Time","name":"Posterize Time","params":{"Frame Rate":6}}]},{"id":"twi_054","name":"Cinematic 24fps Film Cadence","category":"Twixtor & Time","tag":"Cinema","desc":"Standard 24fps filmic frame rate lock","ops":[{"op":"effect","match":"ADBE Posterize Time","name":"Posterize Time","params":{"Frame Rate":24}}]},{"id":"twi_055","name":"Echo Ghost Trail (3 Frames)","category":"Twixtor & Time","tag":"AMV","desc":"Dreamy 3-echo translucent motion trail","ops":[{"op":"effect","match":"ADBE Echo","name":"Echo Trail","params":{"Echo Time (seconds)":-0.04,"Number Of Echoes":3,"Decay":0.65}}]},{"id":"twi_056","name":"Echo Heavy Speed Trail (6 Frames)","category":"Twixtor & Time","tag":"AMV","desc":"Anime afterimage 6-frame speed trail","ops":[{"op":"effect","match":"ADBE Echo","name":"Echo Trail","params":{"Echo Time (seconds)":-0.04,"Number Of Echoes":6,"Decay":0.65}}]},{"id":"twi_057","name":"Echo Neon Add Trail","category":"Twixtor & Time","tag":"Music","desc":"Additive glowing afterimage streak","ops":[{"op":"effect","match":"ADBE Echo","name":"Echo Neon","params":{"Echo Time (seconds)":-0.035,"Number Of Echoes":5,"Decay":0.72,"Echo Operator":1}}]},{"id":"twi_058","name":"Timewarp Smooth 30% Flow","category":"Twixtor & Time","tag":"Twixtor","desc":"Native AE Timewarp optical-flow 30% speed","ops":[{"op":"effect","match":"ADBE Timewarp","name":"Timewarp Optical Flow","params":{"Speed":30}}]},{"id":"twi_059","name":"Timewarp Smooth 15% Flow","category":"Twixtor & Time","tag":"Twixtor","desc":"Native AE Timewarp optical-flow 15% speed","ops":[{"op":"effect","match":"ADBE Timewarp","name":"Timewarp Optical Flow","params":{"Speed":15}}]},{"id":"twi_060","name":"Timewarp 250% Fast Motion","category":"Twixtor & Time","tag":"Twixtor","desc":"Native AE Timewarp 250% speed with blur","ops":[{"op":"effect","match":"ADBE Timewarp","name":"Timewarp Optical Flow","params":{"Speed":250}}]},{"id":"twi_061","name":"Time Displacement Slit-Scan","category":"Twixtor & Time","tag":"VFX","desc":"Surreal temporal wave distortion","ops":[{"op":"effect","match":"ADBE Posterize Time","name":"Posterize Time","params":{"Frame Rate":15}}]},{"id":"twi_062","name":"RSMB-Style Motion Blur (Light)","category":"Twixtor & Time","tag":"Blur","desc":"Smooth optical motion blur (120 shutter)","ops":[{"op":"effect","match":"ADBE Pixel Motion Blur","name":"Pixel Motion Blur (RSMB)","params":{"Shutter Angle":120}}]},{"id":"twi_063","name":"RSMB-Style Motion Blur (Medium)","category":"Twixtor & Time","tag":"Blur","desc":"Standard RSMB-like 180-degree motion blur","ops":[{"op":"effect","match":"ADBE Pixel Motion Blur","name":"Pixel Motion Blur (RSMB)","params":{"Shutter Angle":180}}]},{"id":"twi_064","name":"RSMB-Style Motion Blur (Heavy)","category":"Twixtor & Time","tag":"Blur","desc":"Cinematic streaky 320-degree motion blur","ops":[{"op":"effect","match":"ADBE Pixel Motion Blur","name":"Pixel Motion Blur (RSMB)","params":{"Shutter Angle":320}}]},{"id":"twi_065","name":"CC Force Motion Blur (180)","category":"Twixtor & Time","tag":"Blur","desc":"Multi-sample 180-degree frame motion blur","ops":[{"op":"effect","match":"CC Force Motion Blur","name":"CC Force Motion Blur","params":{"Shutter Angle":180,"Motion Blur Samples":12}}]},{"id":"twi_066","name":"CC Force Motion Blur (360)","category":"Twixtor & Time","tag":"Blur","desc":"Silky 360-degree long-exposure blur","ops":[{"op":"effect","match":"CC Force Motion Blur","name":"CC Force Motion Blur","params":{"Shutter Angle":360,"Motion Blur Samples":12}}]},{"id":"twi_067","name":"Strobe Blink 6Hz Flash","category":"Twixtor & Time","tag":"Edit","desc":"Rhythmic 6Hz strobe flash cut","ops":[{"op":"effect","match":"ADBE Strobe","name":"Strobe Flash","params":{"Strobe Duration (seconds)":0.08,"Strobe Period (seconds)":0.16}}]},{"id":"twi_068","name":"Strobe Blink 12Hz Rapid","category":"Twixtor & Time","tag":"AMV","desc":"High-speed 12Hz club/anime strobe","ops":[{"op":"effect","match":"ADBE Strobe","name":"Strobe Flash","params":{"Strobe Duration (seconds)":0.04,"Strobe Period (seconds)":0.08}}]},{"id":"dee_069","name":"Deep Glow Classic (3-Pass)","category":"Deep Glow & Neon","tag":"Deep Glow","desc":"True exponential 3-pass Deep Glow stack","ops":[{"op":"effect","match":"ADBE Glo2","name":"Deep Glow Pass 1","params":{"Glow Threshold":68,"Glow Radius":12,"Glow Intensity":0.9}},{"op":"effect","match":"ADBE Glo2","name":"Deep Glow Pass 2","params":{"Glow Threshold":68,"Glow Radius":55,"Glow Intensity":0.7}},{"op":"effect","match":"ADBE Glo2","name":"Deep Glow Pass 3","params":{"Glow Threshold":68,"Glow Radius":180,"Glow Intensity":0.45}}]},{"id":"dee_070","name":"Deep Glow Intense Anime","category":"Deep Glow & Neon","tag":"AMV","desc":"Punchy high-bloom anime energy glow","ops":[{"op":"effect","match":"ADBE Glo2","name":"Deep Glow Pass 1","params":{"Glow Threshold":55,"Glow Radius":15,"Glow Intensity":1.2}},{"op":"effect","match":"ADBE Glo2","name":"Deep Glow Pass 2","params":{"Glow Threshold":55,"Glow Radius":70,"Glow Intensity":0.9}},{"op":"effect","match":"ADBE Glo2","name":"Deep Glow Pass 3","params":{"Glow Threshold":55,"Glow Radius":220,"Glow Intensity":0.55}}]},{"id":"dee_071","name":"Deep Glow Subtle Pro","category":"Deep Glow & Neon","tag":"Cinema","desc":"Refined filmic highlight bloom","ops":[{"op":"effect","match":"ADBE Glo2","name":"Deep Glow Pass 1","params":{"Glow Threshold":78,"Glow Radius":10,"Glow Intensity":0.55}},{"op":"effect","match":"ADBE Glo2","name":"Deep Glow Pass 2","params":{"Glow Threshold":78,"Glow Radius":45,"Glow Intensity":0.4}},{"op":"effect","match":"ADBE Glo2","name":"Deep Glow Pass 3","params":{"Glow Threshold":78,"Glow Radius":140,"Glow Intensity":0.25}}]},{"id":"dee_072","name":"Deep Glow Cyber Cyan","category":"Deep Glow & Neon","tag":"Neon","desc":"Electric cyan multi-pass neon aura","ops":[{"op":"effect","match":"ADBE Glo2","name":"Deep Glow Pass 1","params":{"Glow Threshold":58,"Glow Radius":14,"Glow Intensity":1.1,"Glow Colors":2,"Color A":[0.0,0.9,1.0,1.0]}},{"op":"effect","match":"ADBE Glo2","name":"Deep Glow Pass 2","params":{"Glow Threshold":58,"Glow Radius":65,"Glow Intensity":0.85,"Glow Colors":2,"Color A":[0.0,0.9,1.0,1.0]}},{"op":"effect","match":"ADBE Glo2","name":"Deep Glow Pass 3","params":{"Glow Threshold":58,"Glow Radius":190,"Glow Intensity":0.5,"Glow Colors":2,"Color A":[0.0,0.9,1.0,1.0]}}]},{"id":"dee_073","name":"Deep Glow Neon Magenta","category":"Deep Glow & Neon","tag":"Neon","desc":"Synthwave magenta-pink neon bloom","ops":[{"op":"effect","match":"ADBE Glo2","name":"Deep Glow Pass 1","params":{"Glow Threshold":58,"Glow Radius":14,"Glow Intensity":1.1,"Glow Colors":2,"Color A":[1.0,0.08,0.75,1.0]}},{"op":"effect","match":"ADBE Glo2","name":"Deep Glow Pass 2","params":{"Glow Threshold":58,"Glow Radius":65,"Glow Intensity":0.85,"Glow Colors":2,"Color A":[1.0,0.08,0.75,1.0]}},{"op":"effect","match":"ADBE Glo2","name":"Deep Glow Pass 3","params":{"Glow Threshold":58,"Glow Radius":190,"Glow Intensity":0.5,"Glow Colors":2,"Color A":[1.0,0.08,0.75,1.0]}}]},{"id":"dee_074","name":"Deep Glow Golden Sun","category":"Deep Glow & Neon","tag":"Cinema","desc":"Warm amber-gold heavenly glow","ops":[{"op":"effect","match":"ADBE Glo2","name":"Deep Glow Pass 1","params":{"Glow Threshold":62,"Glow Radius":18,"Glow Intensity":0.95,"Glow Colors":2,"Color A":[1.0,0.72,0.15,1.0]}},{"op":"effect","match":"ADBE Glo2","name":"Deep Glow Pass 2","params":{"Glow Threshold":62,"Glow Radius":80,"Glow Intensity":0.75,"Glow Colors":2,"Color A":[1.0,0.72,0.15,1.0]}},{"op":"effect","match":"ADBE Glo2","name":"Deep Glow Pass 3","params":{"Glow Threshold":62,"Glow Radius":240,"Glow Intensity":0.4,"Glow Colors":2,"Color A":[1.0,0.72,0.15,1.0]}}]},{"id":"dee_075","name":"Deep Glow Crimson Rage","category":"Deep Glow & Neon","tag":"AMV","desc":"Aggressive red aura for anime power-ups","ops":[{"op":"effect","match":"ADBE Glo2","name":"Deep Glow Pass 1","params":{"Glow Threshold":52,"Glow Radius":16,"Glow Intensity":1.25,"Glow Colors":2,"Color A":[1.0,0.08,0.08,1.0]}},{"op":"effect","match":"ADBE Glo2","name":"Deep Glow Pass 2","params":{"Glow Threshold":52,"Glow Radius":75,"Glow Intensity":0.9,"Glow Colors":2,"Color A":[1.0,0.08,0.08,1.0]}},{"op":"effect","match":"ADBE Glo2","name":"Deep Glow Pass 3","params":{"Glow Threshold":52,"Glow Radius":210,"Glow Intensity":0.5,"Glow Colors":2,"Color A":[1.0,0.08,0.08,1.0]}}]},{"id":"dee_076","name":"Deep Glow Emerald Matrix","category":"Deep Glow & Neon","tag":"Neon","desc":"Toxic green sci-fi hologram glow","ops":[{"op":"effect","match":"ADBE Glo2","name":"Deep Glow Pass 1","params":{"Glow Threshold":58,"Glow Radius":12,"Glow Intensity":1.1,"Glow Colors":2,"Color A":[0.1,1.0,0.35,1.0]}},{"op":"effect","match":"ADBE Glo2","name":"Deep Glow Pass 2","params":{"Glow Threshold":58,"Glow Radius":60,"Glow Intensity":0.8,"Glow Colors":2,"Color A":[0.1,1.0,0.35,1.0]}},{"op":"effect","match":"ADBE Glo2","name":"Deep Glow Pass 3","params":{"Glow Threshold":58,"Glow Radius":175,"Glow Intensity":0.45,"Glow Colors":2,"Color A":[0.1,1.0,0.35,1.0]}}]},{"id":"dee_077","name":"Deep Glow Royal Purple","category":"Deep Glow & Neon","tag":"AMV","desc":"Gojo-style violet energy bloom","ops":[{"op":"effect","match":"ADBE Glo2","name":"Deep Glow Pass 1","params":{"Glow Threshold":54,"Glow Radius":15,"Glow Intensity":1.2,"Glow Colors":2,"Color A":[0.62,0.15,1.0,1.0]}},{"op":"effect","match":"ADBE Glo2","name":"Deep Glow Pass 2","params":{"Glow Threshold":54,"Glow Radius":72,"Glow Intensity":0.85,"Glow Colors":2,"Color A":[0.62,0.15,1.0,1.0]}},{"op":"effect","match":"ADBE Glo2","name":"Deep Glow Pass 3","params":{"Glow Threshold":54,"Glow Radius":215,"Glow Intensity":0.5,"Glow Colors":2,"Color A":[0.62,0.15,1.0,1.0]}}]},{"id":"dee_078","name":"Deep Glow Electric Blue","category":"Deep Glow & Neon","tag":"Neon","desc":"Sharp sapphire lightning glow","ops":[{"op":"effect","match":"ADBE Glo2","name":"Deep Glow Pass 1","params":{"Glow Threshold":56,"Glow Radius":12,"Glow Intensity":1.15,"Glow Colors":2,"Color A":[0.1,0.45,1.0,1.0]}},{"op":"effect","match":"ADBE Glo2","name":"Deep Glow Pass 2","params":{"Glow Threshold":56,"Glow Radius":58,"Glow Intensity":0.85,"Glow Colors":2,"Color A":[0.1,0.45,1.0,1.0]}},{"op":"effect","match":"ADBE Glo2","name":"Deep Glow Pass 3","params":{"Glow Threshold":56,"Glow Radius":185,"Glow Intensity":0.5,"Glow Colors":2,"Color A":[0.1,0.45,1.0,1.0]}}]},{"id":"dee_079","name":"Deep Glow Pure White Angelic","category":"Deep Glow & Neon","tag":"Cinema","desc":"Clean high-key white heavenly bloom","ops":[{"op":"effect","match":"ADBE Glo2","name":"Deep Glow Pass 1","params":{"Glow Threshold":65,"Glow Radius":20,"Glow Intensity":1.0,"Glow Colors":2,"Color A":[1.0,1.0,1.0,1.0]}},{"op":"effect","match":"ADBE Glo2","name":"Deep Glow Pass 2","params":{"Glow Threshold":65,"Glow Radius":90,"Glow Intensity":0.8,"Glow Colors":2,"Color A":[1.0,1.0,1.0,1.0]}},{"op":"effect","match":"ADBE Glo2","name":"Deep Glow Pass 3","params":{"Glow Threshold":65,"Glow Radius":260,"Glow Intensity":0.5,"Glow Colors":2,"Color A":[1.0,1.0,1.0,1.0]}}]},{"id":"dee_080","name":"Deep Glow Sunset Coral","category":"Deep Glow & Neon","tag":"Vlog","desc":"Soft peach-coral sunset bloom","ops":[{"op":"effect","match":"ADBE Glo2","name":"Deep Glow Pass 1","params":{"Glow Threshold":66,"Glow Radius":16,"Glow Intensity":0.85,"Glow Colors":2,"Color A":[1.0,0.42,0.35,1.0]}},{"op":"effect","match":"ADBE Glo2","name":"Deep Glow Pass 2","params":{"Glow Threshold":66,"Glow Radius":70,"Glow Intensity":0.65,"Glow Colors":2,"Color A":[1.0,0.42,0.35,1.0]}},{"op":"effect","match":"ADBE Glo2","name":"Deep Glow Pass 3","params":{"Glow Threshold":66,"Glow Radius":200,"Glow Intensity":0.35,"Glow Colors":2,"Color A":[1.0,0.42,0.35,1.0]}}]},{"id":"dee_081","name":"Film Halation 35mm Red","category":"Deep Glow & Neon","tag":"Film","desc":"Authentic Kodak 35mm red highlight halation","ops":[{"op":"effect","match":"ADBE Glo2","name":"Deep Glow Pass 1","params":{"Glow Threshold":76,"Glow Radius":8,"Glow Intensity":0.7,"Glow Colors":2,"Color A":[1.0,0.18,0.08,1.0]}},{"op":"effect","match":"ADBE Glo2","name":"Deep Glow Pass 2","params":{"Glow Threshold":76,"Glow Radius":35,"Glow Intensity":0.45,"Glow Colors":2,"Color A":[1.0,0.18,0.08,1.0]}},{"op":"effect","match":"ADBE Glo2","name":"Deep Glow Pass 3","params":{"Glow Threshold":76,"Glow Radius":110,"Glow Intensity":0.2,"Glow Colors":2,"Color A":[1.0,0.18,0.08,1.0]}}]},{"id":"dee_082","name":"Dreamy Orton Soft Glow","category":"Deep Glow & Neon","tag":"Cinema","desc":"Silky diffused dreamy highlight haze","ops":[{"op":"effect","match":"ADBE Glo2","name":"Deep Glow Pass 1","params":{"Glow Threshold":50,"Glow Radius":25,"Glow Intensity":0.65}},{"op":"effect","match":"ADBE Glo2","name":"Deep Glow Pass 2","params":{"Glow Threshold":50,"Glow Radius":110,"Glow Intensity":0.45}}]},{"id":"dee_083","name":"Pro-Mist 1/4 Filter Look","category":"Deep Glow & Neon","tag":"Film","desc":"Subtle Black Pro-Mist lens diffusion","ops":[{"op":"effect","match":"ADBE Glo2","name":"Deep Glow Pass 1","params":{"Glow Threshold":74,"Glow Radius":18,"Glow Intensity":0.42}},{"op":"effect","match":"ADBE Glo2","name":"Deep Glow Pass 2","params":{"Glow Threshold":74,"Glow Radius":85,"Glow Intensity":0.28}}]},{"id":"dee_084","name":"Pro-Mist 1/2 Heavy Diffusion","category":"Deep Glow & Neon","tag":"Film","desc":"Strong vintage halation & highlight bloom","ops":[{"op":"effect","match":"ADBE Glo2","name":"Deep Glow Pass 1","params":{"Glow Threshold":64,"Glow Radius":24,"Glow Intensity":0.65}},{"op":"effect","match":"ADBE Glo2","name":"Deep Glow Pass 2","params":{"Glow Threshold":64,"Glow Radius":120,"Glow Intensity":0.42}}]},{"id":"dee_085","name":"Neon Sign Tube Flicker","category":"Deep Glow & Neon","tag":"Neon","desc":"Tight neon core + outer bloom + flicker","ops":[{"op":"effect","match":"ADBE Glo2","name":"Deep Glow Pass 1","params":{"Glow Threshold":48,"Glow Radius":8,"Glow Intensity":1.3,"Glow Colors":2,"Color A":[0.0,0.95,1.0,1.0]}},{"op":"effect","match":"ADBE Glo2","name":"Deep Glow Pass 2","params":{"Glow Threshold":48,"Glow Radius":36,"Glow Intensity":0.9,"Glow Colors":2,"Color A":[0.0,0.95,1.0,1.0]}},{"op":"effect","match":"ADBE Glo2","name":"Deep Glow Pass 3","params":{"Glow Threshold":48,"Glow Radius":125,"Glow Intensity":0.45,"Glow Colors":2,"Color A":[0.0,0.95,1.0,1.0]}},{"op":"expr","prop":"Opacity","code":"var n=wiggle(14,35); Math.max(40, Math.min(100, n));"}]},{"id":"dee_086","name":"Starburst Anamorphic Streak","category":"Deep Glow & Neon","tag":"Cinema","desc":"Horizontal sci-fi flare glow","ops":[{"op":"effect","match":"ADBE Glo2","name":"Deep Glow Pass 1","params":{"Glow Threshold":70,"Glow Radius":14,"Glow Intensity":1.0,"Glow Colors":2,"Color A":[0.25,0.65,1.0,1.0]}},{"op":"effect","match":"ADBE Glo2","name":"Deep Glow Pass 2","params":{"Glow Threshold":70,"Glow Radius":95,"Glow Intensity":0.65,"Glow Colors":2,"Color A":[0.25,0.65,1.0,1.0]}}]},{"id":"dee_087","name":"Saber Edge Glow Blue","category":"Deep Glow & Neon","tag":"VFX","desc":"Find Edges + Deep Glow neon outline","ops":[{"op":"effect","match":"ADBE Find Edges","name":"Edge Extract","params":{"Invert":1}},{"op":"effect","match":"ADBE Glo2","name":"Deep Glow Pass 1","params":{"Glow Threshold":35,"Glow Radius":10,"Glow Intensity":1.3,"Glow Colors":2,"Color A":[0.1,0.75,1.0,1.0]}},{"op":"effect","match":"ADBE Glo2","name":"Deep Glow Pass 2","params":{"Glow Threshold":35,"Glow Radius":48,"Glow Intensity":0.9,"Glow Colors":2,"Color A":[0.1,0.75,1.0,1.0]}},{"op":"effect","match":"ADBE Glo2","name":"Deep Glow Pass 3","params":{"Glow Threshold":35,"Glow Radius":150,"Glow Intensity":0.5,"Glow Colors":2,"Color A":[0.1,0.75,1.0,1.0]}}]},{"id":"dee_088","name":"Saber Edge Glow Fire","category":"Deep Glow & Neon","tag":"VFX","desc":"Find Edges + Fiery orange-red neon outline","ops":[{"op":"effect","match":"ADBE Find Edges","name":"Edge Extract","params":{"Invert":1}},{"op":"effect","match":"ADBE Glo2","name":"Deep Glow Pass 1","params":{"Glow Threshold":35,"Glow Radius":10,"Glow Intensity":1.3,"Glow Colors":2,"Color A":[1.0,0.35,0.05,1.0]}},{"op":"effect","match":"ADBE Glo2","name":"Deep Glow Pass 2","params":{"Glow Threshold":35,"Glow Radius":48,"Glow Intensity":0.9,"Glow Colors":2,"Color A":[1.0,0.35,0.05,1.0]}},{"op":"effect","match":"ADBE Glo2","name":"Deep Glow Pass 3","params":{"Glow Threshold":35,"Glow Radius":150,"Glow Intensity":0.5,"Glow Colors":2,"Color A":[1.0,0.35,0.05,1.0]}}]},{"id":"dee_089","name":"Exposure Flash Impact White","category":"Deep Glow & Neon","tag":"AMV","desc":"Bright +3.5 stop flash decaying cleanly","ops":[{"op":"effect","match":"ADBE Exposure2","name":"Flash Exposure","params":{"Exposure":3.2}},{"op":"effect","match":"ADBE Glo2","name":"Deep Glow Pass 1","params":{"Glow Threshold":60,"Glow Radius":25,"Glow Intensity":1.1}}]},{"id":"dee_090","name":"Exposure Dip Black Hit","category":"Deep Glow & Neon","tag":"Edit","desc":"Sharp -3.0 stop dip-to-dark impact","ops":[{"op":"effect","match":"ADBE Exposure2","name":"Dark Dip","params":{"Exposure":-2.8}},{"op":"effect","match":"ADBE Glo2","name":"Deep Glow Pass 1","params":{"Glow Threshold":60,"Glow Radius":10,"Glow Intensity":0.3}}]},{"id":"dee_091","name":"Anime Eye Shine Bloom","category":"Deep Glow & Neon","tag":"AMV","desc":"Tight crisp 80% threshold highlight sparkle","ops":[{"op":"effect","match":"ADBE Glo2","name":"Deep Glow Pass 1","params":{"Glow Threshold":82,"Glow Radius":8,"Glow Intensity":1.35}},{"op":"effect","match":"ADBE Glo2","name":"Deep Glow Pass 2","params":{"Glow Threshold":82,"Glow Radius":32,"Glow Intensity":0.75}}]},{"id":"dee_092","name":"Cyberpunk Wet Street Glow","category":"Deep Glow & Neon","tag":"Neon","desc":"Dual magenta-cyan atmospheric haze","ops":[{"op":"effect","match":"ADBE Glo2","name":"Deep Glow Pass 1","params":{"Glow Threshold":60,"Glow Radius":18,"Glow Intensity":0.9,"Glow Colors":2,"Color A":[0.85,0.2,0.95,1.0]}},{"op":"effect","match":"ADBE Glo2","name":"Deep Glow Pass 2","params":{"Glow Threshold":60,"Glow Radius":85,"Glow Intensity":0.7,"Glow Colors":2,"Color A":[0.85,0.2,0.95,1.0]}},{"op":"effect","match":"ADBE Glo2","name":"Deep Glow Pass 3","params":{"Glow Threshold":60,"Glow Radius":220,"Glow Intensity":0.4,"Glow Colors":2,"Color A":[0.85,0.2,0.95,1.0]}}]},{"id":"dee_093","name":"Soft Pastel Kawaii Glow","category":"Deep Glow & Neon","tag":"Anime","desc":"Airy pink-white pastel bloom","ops":[{"op":"effect","match":"ADBE Glo2","name":"Deep Glow Pass 1","params":{"Glow Threshold":58,"Glow Radius":22,"Glow Intensity":0.75,"Glow Colors":2,"Color A":[1.0,0.72,0.88,1.0]}},{"op":"effect","match":"ADBE Glo2","name":"Deep Glow Pass 2","params":{"Glow Threshold":58,"Glow Radius":95,"Glow Intensity":0.5,"Glow Colors":2,"Color A":[1.0,0.72,0.88,1.0]}}]},{"id":"dee_094","name":"Radioactive Yellow Glow","category":"Deep Glow & Neon","tag":"VFX","desc":"High-contrast hazard yellow aura","ops":[{"op":"effect","match":"ADBE Glo2","name":"Deep Glow Pass 1","params":{"Glow Threshold":54,"Glow Radius":14,"Glow Intensity":1.15,"Glow Colors":2,"Color A":[1.0,0.95,0.1,1.0]}},{"op":"effect","match":"ADBE Glo2","name":"Deep Glow Pass 2","params":{"Glow Threshold":54,"Glow Radius":62,"Glow Intensity":0.8,"Glow Colors":2,"Color A":[1.0,0.95,0.1,1.0]}},{"op":"effect","match":"ADBE Glo2","name":"Deep Glow Pass 3","params":{"Glow Threshold":54,"Glow Radius":180,"Glow Intensity":0.45,"Glow Colors":2,"Color A":[1.0,0.95,0.1,1.0]}}]},{"id":"dee_095","name":"Ice Frost Crystal Glow","category":"Deep Glow & Neon","tag":"VFX","desc":"Crisp glacier blue-white cold shimmer","ops":[{"op":"effect","match":"ADBE Glo2","name":"Deep Glow Pass 1","params":{"Glow Threshold":66,"Glow Radius":12,"Glow Intensity":1.0,"Glow Colors":2,"Color A":[0.65,0.92,1.0,1.0]}},{"op":"effect","match":"ADBE Glo2","name":"Deep Glow Pass 2","params":{"Glow Threshold":66,"Glow Radius":54,"Glow Intensity":0.75,"Glow Colors":2,"Color A":[0.65,0.92,1.0,1.0]}},{"op":"effect","match":"ADBE Glo2","name":"Deep Glow Pass 3","params":{"Glow Threshold":66,"Glow Radius":165,"Glow Intensity":0.45,"Glow Colors":2,"Color A":[0.65,0.92,1.0,1.0]}}]},{"id":"dee_096","name":"Golden Hour Backlight Haze","category":"Deep Glow & Neon","tag":"Vlog","desc":"Warm sunny lens bloom","ops":[{"op":"effect","match":"ADBE Glo2","name":"Deep Glow Pass 1","params":{"Glow Threshold":68,"Glow Radius":28,"Glow Intensity":0.6,"Glow Colors":2,"Color A":[1.0,0.82,0.45,1.0]}},{"op":"effect","match":"ADBE Glo2","name":"Deep Glow Pass 2","params":{"Glow Threshold":68,"Glow Radius":130,"Glow Intensity":0.4,"Glow Colors":2,"Color A":[1.0,0.82,0.45,1.0]}}]},{"id":"dee_097","name":"Concert Stage Spot Bloom","category":"Deep Glow & Neon","tag":"Music","desc":"Live concert bright spotlight flare","ops":[{"op":"effect","match":"ADBE Glo2","name":"Deep Glow Pass 1","params":{"Glow Threshold":72,"Glow Radius":16,"Glow Intensity":1.05}},{"op":"effect","match":"ADBE Glo2","name":"Deep Glow Pass 2","params":{"Glow Threshold":72,"Glow Radius":75,"Glow Intensity":0.75}},{"op":"effect","match":"ADBE Glo2","name":"Deep Glow Pass 3","params":{"Glow Threshold":72,"Glow Radius":210,"Glow Intensity":0.45}}]},{"id":"dee_098","name":"Ultra Clean Text Glow","category":"Deep Glow & Neon","tag":"YouTube","desc":"Crisp readable glow for captions & titles","ops":[{"op":"effect","match":"ADBE Glo2","name":"Deep Glow Pass 1","params":{"Glow Threshold":40,"Glow Radius":10,"Glow Intensity":0.85}},{"op":"effect","match":"ADBE Glo2","name":"Deep Glow Pass 2","params":{"Glow Threshold":40,"Glow Radius":38,"Glow Intensity":0.45}}]},{"id":"dee_099","name":"Subtle UI Neon Border","category":"Deep Glow & Neon","tag":"Motion","desc":"Tight 12px UI accent glow","ops":[{"op":"effect","match":"ADBE Glo2","name":"Deep Glow Pass 1","params":{"Glow Threshold":45,"Glow Radius":12,"Glow Intensity":0.95,"Glow Colors":2,"Color A":[0.2,0.85,1.0,1.0]}}]},{"id":"dee_100","name":"Solar Flare Overdrive","category":"Deep Glow & Neon","tag":"VFX","desc":"Blinding nuclear bloom for climaxes","ops":[{"op":"effect","match":"ADBE Glo2","name":"Deep Glow Pass 1","params":{"Glow Threshold":42,"Glow Radius":20,"Glow Intensity":1.4,"Glow Colors":2,"Color A":[1.0,0.6,0.15,1.0]}},{"op":"effect","match":"ADBE Glo2","name":"Deep Glow Pass 2","params":{"Glow Threshold":42,"Glow Radius":95,"Glow Intensity":1.0,"Glow Colors":2,"Color A":[1.0,0.6,0.15,1.0]}},{"op":"effect","match":"ADBE Glo2","name":"Deep Glow Pass 3","params":{"Glow Threshold":42,"Glow Radius":280,"Glow Intensity":0.65,"Glow Colors":2,"Color A":[1.0,0.6,0.15,1.0]}}]},{"id":"dee_101","name":"Moody Blue Night Glow","category":"Deep Glow & Neon","tag":"Doc","desc":"Subtle cool midnight highlight halo","ops":[{"op":"effect","match":"ADBE Glo2","name":"Deep Glow Pass 1","params":{"Glow Threshold":74,"Glow Radius":16,"Glow Intensity":0.65,"Glow Colors":2,"Color A":[0.25,0.55,1.0,1.0]}},{"op":"effect","match":"ADBE Glo2","name":"Deep Glow Pass 2","params":{"Glow Threshold":74,"Glow Radius":70,"Glow Intensity":0.4,"Glow Colors":2,"Color A":[0.25,0.55,1.0,1.0]}}]},{"id":"dee_102","name":"Emerald Healing Aura","category":"Deep Glow & Neon","tag":"Anime","desc":"Soft restorative mint-green bloom","ops":[{"op":"effect","match":"ADBE Glo2","name":"Deep Glow Pass 1","params":{"Glow Threshold":60,"Glow Radius":18,"Glow Intensity":0.95,"Glow Colors":2,"Color A":[0.25,1.0,0.68,1.0]}},{"op":"effect","match":"ADBE Glo2","name":"Deep Glow Pass 2","params":{"Glow Threshold":60,"Glow Radius":82,"Glow Intensity":0.7,"Glow Colors":2,"Color A":[0.25,1.0,0.68,1.0]}},{"op":"effect","match":"ADBE Glo2","name":"Deep Glow Pass 3","params":{"Glow Threshold":60,"Glow Radius":200,"Glow Intensity":0.4,"Glow Colors":2,"Color A":[0.25,1.0,0.68,1.0]}}]},{"id":"dee_103","name":"Retro CRT Phosphor Glow","category":"Deep Glow & Neon","tag":"Retro","desc":"Warm 80s arcade screen phosphor bloom","ops":[{"op":"effect","match":"ADBE Glo2","name":"Deep Glow Pass 1","params":{"Glow Threshold":56,"Glow Radius":10,"Glow Intensity":0.9,"Glow Colors":2,"Color A":[0.45,0.85,1.0,1.0]}},{"op":"effect","match":"ADBE Glo2","name":"Deep Glow Pass 2","params":{"Glow Threshold":56,"Glow Radius":44,"Glow Intensity":0.55,"Glow Colors":2,"Color A":[0.45,0.85,1.0,1.0]}}]},{"id":"dee_104","name":"Divine Light Rays Bloom","category":"Deep Glow & Neon","tag":"Cinema","desc":"Deep Glow + Radial Fast Blur god-rays","ops":[{"op":"effect","match":"ADBE Glo2","name":"Deep Glow Pass 1","params":{"Glow Threshold":64,"Glow Radius":15,"Glow Intensity":1.0}},{"op":"effect","match":"ADBE Glo2","name":"Deep Glow Pass 2","params":{"Glow Threshold":64,"Glow Radius":70,"Glow Intensity":0.65}},{"op":"effect","match":"CC Radial Fast Blur","name":"Light Rays","params":{"Amount":62}}]},{"id":"zoo_105","name":"Smooth Zoom In (100->185%)","category":"Zooms & Transitions","tag":"AMV","desc":"Snappy eased zoom-in with motion tile","ops":[{"op":"effect","match":"ADBE Tile","name":"Motion Tile","params":{"Output Width":200,"Output Height":200,"Mirror Edges":1}},{"op":"keys","prop":"Scale","from":[100,100],"to":[185,185],"dur":0.45,"ease":[85,25]},{"op":"effect","match":"CC Radial Fast Blur","name":"Zoom Blur","params":{"Amount":28}}]},{"id":"zoo_106","name":"Smooth Zoom Out (185->100%)","category":"Zooms & Transitions","tag":"AMV","desc":"Snappy eased zoom-out pull back","ops":[{"op":"effect","match":"ADBE Tile","name":"Motion Tile","params":{"Output Width":200,"Output Height":200,"Mirror Edges":1}},{"op":"keys","prop":"Scale","from":[185,185],"to":[100,100],"dur":0.45,"ease":[25,85]},{"op":"effect","match":"CC Radial Fast Blur","name":"Zoom Blur","params":{"Amount":28}}]},{"id":"zoo_107","name":"Hyper Zoom In (100->320%)","category":"Zooms & Transitions","tag":"AMV","desc":"Extreme anime rush zoom-in + optics warp","ops":[{"op":"effect","match":"ADBE Tile","name":"Motion Tile","params":{"Output Width":200,"Output Height":200,"Mirror Edges":1}},{"op":"keys","prop":"Scale","from":[100,100],"to":[320,320],"dur":0.38,"ease":[92,18]},{"op":"effect","match":"ADBE Optics Compensation","name":"Optics Warp","params":{"Field Of View (FOV)":65,"Reverse Lens Distortion":1}}]},{"id":"zoo_108","name":"Hyper Zoom Out (320->100%)","category":"Zooms & Transitions","tag":"AMV","desc":"Extreme pull-out drop with optics warp","ops":[{"op":"effect","match":"ADBE Tile","name":"Motion Tile","params":{"Output Width":200,"Output Height":200,"Mirror Edges":1}},{"op":"keys","prop":"Scale","from":[320,320],"to":[100,100],"dur":0.38,"ease":[18,92]},{"op":"effect","match":"ADBE Optics Compensation","name":"Optics Warp","params":{"Field Of View (FOV)":65,"Reverse Lens Distortion":1}}]},{"id":"zoo_109","name":"YouTube Punch-In (100->118%)","category":"Zooms & Transitions","tag":"YouTube","desc":"Clean talking-head emphasis zoom","ops":[{"op":"keys","prop":"Scale","from":[100,100],"to":[118,118],"dur":0.3,"ease":[75,75]}]},{"id":"zoo_110","name":"YouTube Punch-Out (118->100%)","category":"Zooms & Transitions","tag":"YouTube","desc":"Clean talking-head zoom back out","ops":[{"op":"keys","prop":"Scale","from":[118,118],"to":[100,100],"dur":0.3,"ease":[75,75]}]},{"id":"zoo_111","name":"Ken Burns Slow Zoom In","category":"Zooms & Transitions","tag":"Doc","desc":"Documentary slow 4-second push-in","ops":[{"op":"keys","prop":"Scale","from":[100,100],"to":[116,116],"dur":4.0,"ease":[33,33]}]},{"id":"zoo_112","name":"Ken Burns Slow Zoom Out","category":"Zooms & Transitions","tag":"Doc","desc":"Documentary slow 4-second pull-out","ops":[{"op":"keys","prop":"Scale","from":[116,116],"to":[100,100],"dur":4.0,"ease":[33,33]}]},{"id":"zoo_113","name":"Bounce Pop-In (0->100%)","category":"Zooms & Transitions","tag":"YouTube","desc":"Snappy graphic pop-in from zero","ops":[{"op":"keys","prop":"Scale","from":[0,0],"to":[100,100],"dur":0.32,"ease":[20,88]}]},{"id":"zoo_114","name":"Bounce Pop-Out (100->0%)","category":"Zooms & Transitions","tag":"YouTube","desc":"Snappy graphic vanish to zero","ops":[{"op":"keys","prop":"Scale","from":[100,100],"to":[0,0],"dur":0.28,"ease":[88,20]}]},{"id":"zoo_115","name":"Whip Pan Left","category":"Zooms & Transitions","tag":"AMV","desc":"Fast horizontal whip slide left + dir blur","ops":[{"op":"effect","match":"ADBE Tile","name":"Motion Tile","params":{"Output Width":200,"Output Height":200,"Mirror Edges":1}},{"op":"keys","prop":"PosX","from":0,"to":-960,"dur":0.32,"ease":[88,20]},{"op":"effect","match":"ADBE Motion Blur","name":"Directional Blur","params":{"Direction":90,"Blur Length":48}}]},{"id":"zoo_116","name":"Whip Pan Right","category":"Zooms & Transitions","tag":"AMV","desc":"Fast horizontal whip slide right + dir blur","ops":[{"op":"effect","match":"ADBE Tile","name":"Motion Tile","params":{"Output Width":200,"Output Height":200,"Mirror Edges":1}},{"op":"keys","prop":"PosX","from":0,"to":960,"dur":0.32,"ease":[88,20]},{"op":"effect","match":"ADBE Motion Blur","name":"Directional Blur","params":{"Direction":90,"Blur Length":48}}]},{"id":"zoo_117","name":"Whip Pan Up","category":"Zooms & Transitions","tag":"AMV","desc":"Fast vertical whip slide up + dir blur","ops":[{"op":"effect","match":"ADBE Tile","name":"Motion Tile","params":{"Output Width":200,"Output Height":200,"Mirror Edges":1}},{"op":"keys","prop":"PosY","from":0,"to":-540,"dur":0.32,"ease":[88,20]},{"op":"effect","match":"ADBE Motion Blur","name":"Directional Blur","params":{"Direction":0,"Blur Length":48}}]},{"id":"zoo_118","name":"Whip Pan Down","category":"Zooms & Transitions","tag":"AMV","desc":"Fast vertical whip slide down + dir blur","ops":[{"op":"effect","match":"ADBE Tile","name":"Motion Tile","params":{"Output Width":200,"Output Height":200,"Mirror Edges":1}},{"op":"keys","prop":"PosY","from":0,"to":540,"dur":0.32,"ease":[88,20]},{"op":"effect","match":"ADBE Motion Blur","name":"Directional Blur","params":{"Direction":0,"Blur Length":48}}]},{"id":"zoo_119","name":"Slide In From Left","category":"Zooms & Transitions","tag":"Motion","desc":"Clean motion-design entrance from left","ops":[{"op":"keys","prop":"PosX","from":-600,"to":0,"dur":0.45,"ease":[15,85]}]},{"id":"zoo_120","name":"Slide In From Right","category":"Zooms & Transitions","tag":"Motion","desc":"Clean motion-design entrance from right","ops":[{"op":"keys","prop":"PosX","from":600,"to":0,"dur":0.45,"ease":[15,85]}]},{"id":"zoo_121","name":"Slide In From Bottom","category":"Zooms & Transitions","tag":"Motion","desc":"Clean lower-third rise entrance","ops":[{"op":"keys","prop":"PosY","from":320,"to":0,"dur":0.42,"ease":[15,85]}]},{"id":"zoo_122","name":"Slide In From Top","category":"Zooms & Transitions","tag":"Motion","desc":"Clean drop-down entrance from top","ops":[{"op":"keys","prop":"PosY","from":-320,"to":0,"dur":0.42,"ease":[15,85]}]},{"id":"zoo_123","name":"Slide Out To Left","category":"Zooms & Transitions","tag":"Motion","desc":"Clean exit sweep to left","ops":[{"op":"keys","prop":"PosX","from":0,"to":-600,"dur":0.38,"ease":[85,15]}]},{"id":"zoo_124","name":"Slide Out To Right","category":"Zooms & Transitions","tag":"Motion","desc":"Clean exit sweep to right","ops":[{"op":"keys","prop":"PosX","from":0,"to":600,"dur":0.38,"ease":[85,15]}]},{"id":"zoo_125","name":"Spin Whip 90\u00b0 Clockwise","category":"Zooms & Transitions","tag":"AMV","desc":"Fast 90-degree CW spin transition","ops":[{"op":"effect","match":"ADBE Tile","name":"Motion Tile","params":{"Output Width":200,"Output Height":200,"Mirror Edges":1}},{"op":"keys","prop":"Rotation","from":0,"to":90,"dur":0.35,"ease":[85,20]},{"op":"effect","match":"CC Radial Fast Blur","name":"Zoom Blur","params":{"Amount":28}}]},{"id":"zoo_126","name":"Spin Whip 90\u00b0 Counter-CW","category":"Zooms & Transitions","tag":"AMV","desc":"Fast 90-degree CCW spin transition","ops":[{"op":"effect","match":"ADBE Tile","name":"Motion Tile","params":{"Output Width":200,"Output Height":200,"Mirror Edges":1}},{"op":"keys","prop":"Rotation","from":0,"to":-90,"dur":0.35,"ease":[85,20]},{"op":"effect","match":"CC Radial Fast Blur","name":"Zoom Blur","params":{"Amount":28}}]},{"id":"zoo_127","name":"Spin Whip 180\u00b0 Flip","category":"Zooms & Transitions","tag":"AMV","desc":"Dramatic 180-degree snap rotation","ops":[{"op":"effect","match":"ADBE Tile","name":"Motion Tile","params":{"Output Width":200,"Output Height":200,"Mirror Edges":1}},{"op":"keys","prop":"Rotation","from":0,"to":180,"dur":0.4,"ease":[88,22]},{"op":"effect","match":"CC Radial Fast Blur","name":"Zoom Blur","params":{"Amount":28}}]},{"id":"zoo_128","name":"Spin Whip 360\u00b0 Barrel Roll","category":"Zooms & Transitions","tag":"AMV","desc":"Full 360-degree high-energy spin","ops":[{"op":"effect","match":"ADBE Tile","name":"Motion Tile","params":{"Output Width":200,"Output Height":200,"Mirror Edges":1}},{"op":"keys","prop":"Rotation","from":0,"to":360,"dur":0.48,"ease":[85,85]},{"op":"effect","match":"CC Radial Fast Blur","name":"Zoom Blur","params":{"Amount":28}}]},{"id":"zoo_129","name":"Tilt Swivel Entry (-15->0\u00b0)","category":"Zooms & Transitions","tag":"YouTube","desc":"Dynamic card tilt settle","ops":[{"op":"keys","prop":"Rotation","from":-15,"to":0,"dur":0.38,"ease":[18,86]}]},{"id":"zoo_130","name":"Tilt Swivel Exit (0->+15\u00b0)","category":"Zooms & Transitions","tag":"YouTube","desc":"Dynamic card tilt exit","ops":[{"op":"keys","prop":"Rotation","from":0,"to":15,"dur":0.35,"ease":[86,18]}]},{"id":"zoo_131","name":"Smooth Fade In (0.5s)","category":"Zooms & Transitions","tag":"Basic","desc":"Silky 0.5s opacity fade-in","ops":[{"op":"keys","prop":"Opacity","from":0,"to":100,"dur":0.5,"ease":[33,66]}]},{"id":"zoo_132","name":"Smooth Fade Out (0.5s)","category":"Zooms & Transitions","tag":"Basic","desc":"Silky 0.5s opacity fade-out","ops":[{"op":"keys","prop":"Opacity","from":100,"to":0,"dur":0.5,"ease":[66,33]}]},{"id":"zoo_133","name":"Quick Flash Fade In (0.2s)","category":"Zooms & Transitions","tag":"Edit","desc":"Snappy 0.2s quick fade-in","ops":[{"op":"keys","prop":"Opacity","from":0,"to":100,"dur":0.2,"ease":[20,80]}]},{"id":"zoo_134","name":"Slow Cinema Dissolve (1.5s)","category":"Zooms & Transitions","tag":"Cinema","desc":"Emotional 1.5s slow fade-in","ops":[{"op":"keys","prop":"Opacity","from":0,"to":100,"dur":1.5,"ease":[45,55]}]},{"id":"zoo_135","name":"Linear Wipe Left->Right","category":"Zooms & Transitions","tag":"Transition","desc":"Clean feathered linear wipe transition","ops":[{"op":"effect","match":"ADBE Linear Wipe","name":"Linear Wipe","params":{"Wipe Angle":90,"Feather":45,"Transition Completion":0}}]},{"id":"zoo_136","name":"Linear Wipe Right->Left","category":"Zooms & Transitions","tag":"Transition","desc":"Reverse feathered linear wipe","ops":[{"op":"effect","match":"ADBE Linear Wipe","name":"Linear Wipe","params":{"Wipe Angle":270,"Feather":45,"Transition Completion":0}}]},{"id":"zoo_137","name":"Linear Wipe Top->Bottom","category":"Zooms & Transitions","tag":"Transition","desc":"Vertical curtain reveal wipe","ops":[{"op":"effect","match":"ADBE Linear Wipe","name":"Linear Wipe","params":{"Wipe Angle":180,"Feather":45,"Transition Completion":0}}]},{"id":"zoo_138","name":"Radial Clock Wipe","category":"Zooms & Transitions","tag":"Transition","desc":"360-degree circular clock reveal","ops":[{"op":"effect","match":"ADBE Radial Wipe","name":"Radial Wipe","params":{"Feather":30,"Transition Completion":0}}]},{"id":"zoo_139","name":"Venetian Blinds Reveal","category":"Zooms & Transitions","tag":"Transition","desc":"Stylized slat blinds transition","ops":[{"op":"effect","match":"ADBE Venetian Blinds","name":"Venetian Blinds","params":{"Width":28,"Feather":12,"Transition Completion":0}}]},{"id":"zoo_140","name":"CC Scale Wipe Stretch","category":"Zooms & Transitions","tag":"AMV","desc":"Elastic stretch-pull transition","ops":[{"op":"effect","match":"ADBE Tile","name":"Motion Tile","params":{"Output Width":200,"Output Height":200,"Mirror Edges":1}},{"op":"effect","match":"CC Scale Wipe","name":"CC Scale Wipe","params":{"Stretch":45}}]},{"id":"zoo_141","name":"CC Light Wipe Glow Reveal","category":"Zooms & Transitions","tag":"Motion","desc":"Glowing light-edge reveal transition","ops":[{"op":"effect","match":"CC Light Wipe","name":"CC Light Wipe","params":{"Completion":0,"Edge Intensity":80}}]},{"id":"zoo_142","name":"Blur Dissolve In","category":"Zooms & Transitions","tag":"Cinema","desc":"Out-of-focus gaussian blur rack-in","ops":[{"op":"effect","match":"ADBE Gaussian Blur 2","name":"Blur Dissolve","params":{"Blurriness":85}}]},{"id":"zoo_143","name":"Blur Dissolve Out","category":"Zooms & Transitions","tag":"Cinema","desc":"Smooth blur-out transition","ops":[{"op":"effect","match":"ADBE Gaussian Blur 2","name":"Blur Dissolve","params":{"Blurriness":45}}]},{"id":"zoo_144","name":"Optics Warp Pinch In","category":"Zooms & Transitions","tag":"AMV","desc":"Fish-eye lens pinch transition","ops":[{"op":"effect","match":"ADBE Tile","name":"Motion Tile","params":{"Output Width":200,"Output Height":200,"Mirror Edges":1}},{"op":"effect","match":"ADBE Optics Compensation","name":"Optics Warp","params":{"Field Of View (FOV)":95,"Reverse Lens Distortion":1}}]},{"id":"zoo_145","name":"Optics Warp Punch Out","category":"Zooms & Transitions","tag":"AMV","desc":"Fish-eye lens punch-out transition","ops":[{"op":"effect","match":"ADBE Tile","name":"Motion Tile","params":{"Output Width":200,"Output Height":200,"Mirror Edges":1}},{"op":"effect","match":"ADBE Optics Compensation","name":"Optics Warp","params":{"Field Of View (FOV)":95,"Reverse Lens Distortion":1}}]},{"id":"zoo_146","name":"Flash White Cut Transition","category":"Zooms & Transitions","tag":"AMV","desc":"Bright white exposure flash cut","ops":[{"op":"effect","match":"ADBE Exposure2","name":"White Flash","params":{"Exposure":3.0}}]},{"id":"col_147","name":"Teal & Orange Blockbuster","category":"Color Grading & CC","tag":"Cinema","desc":"Hollywood cyan shadows + warm skin tones","ops":[{"op":"effect","match":"ADBE Brightness & Contrast 2","name":"Contrast Grade","params":{"Brightness":6,"Contrast":22}},{"op":"effect","match":"ADBE HUE SATURATION","name":"Color Saturation","params":{"Master Saturation":18}},{"op":"effect","match":"ADBE Sharpen","name":"Crisp Sharpen","params":{"Sharpen Amount":12}}]},{"id":"col_148","name":"Dark Moody Documentary","category":"Color Grading & CC","tag":"Doc","desc":"Dhruv/Netflix-style deep moody contrast","ops":[{"op":"effect","match":"ADBE Brightness & Contrast 2","name":"Contrast Grade","params":{"Brightness":-10,"Contrast":28}},{"op":"effect","match":"ADBE HUE SATURATION","name":"Color Saturation","params":{"Master Saturation":-28}},{"op":"effect","match":"ADBE Tint","name":"Color Tone Tint","params":{"Map White To":[0.18,0.42,0.78,1.0],"Amount to Tint":22}},{"op":"effect","match":"ADBE Sharpen","name":"Crisp Sharpen","params":{"Sharpen Amount":15}}]},{"id":"col_149","name":"Anime HDR Crisp Pop","category":"Color Grading & CC","tag":"AMV","desc":"Ultra-sharp vibrant anime edit CC","ops":[{"op":"effect","match":"ADBE Brightness & Contrast 2","name":"Contrast Grade","params":{"Brightness":8,"Contrast":32}},{"op":"effect","match":"ADBE HUE SATURATION","name":"Color Saturation","params":{"Master Saturation":30}},{"op":"effect","match":"ADBE Sharpen","name":"Crisp Sharpen","params":{"Sharpen Amount":45}}]},{"id":"col_150","name":"Anime Dark Mappa Look","category":"Color Grading & CC","tag":"AMV","desc":"Gritty high-contrast Jujutsu/AOT tone","ops":[{"op":"effect","match":"ADBE Brightness & Contrast 2","name":"Contrast Grade","params":{"Brightness":-12,"Contrast":38}},{"op":"effect","match":"ADBE HUE SATURATION","name":"Color Saturation","params":{"Master Saturation":-18}},{"op":"effect","match":"ADBE Tint","name":"Color Tone Tint","params":{"Map White To":[0.18,0.42,0.78,1.0],"Amount to Tint":22}},{"op":"effect","match":"ADBE Sharpen","name":"Crisp Sharpen","params":{"Sharpen Amount":35}}]},{"id":"col_151","name":"Crisp YouTube Vlog Clean","category":"Color Grading & CC","tag":"YouTube","desc":"Bright, punchy, clean creator grade","ops":[{"op":"effect","match":"ADBE Brightness & Contrast 2","name":"Contrast Grade","params":{"Brightness":10,"Contrast":14}},{"op":"effect","match":"ADBE HUE SATURATION","name":"Color Saturation","params":{"Master Saturation":15}},{"op":"effect","match":"ADBE Sharpen","name":"Crisp Sharpen","params":{"Sharpen Amount":18}}]},{"id":"col_152","name":"Golden Hour Warm Glow","category":"Color Grading & CC","tag":"Vlog","desc":"Rich sunset amber warmth","ops":[{"op":"effect","match":"ADBE Brightness & Contrast 2","name":"Contrast Grade","params":{"Brightness":7,"Contrast":12}},{"op":"effect","match":"ADBE HUE SATURATION","name":"Color Saturation","params":{"Master Saturation":22}},{"op":"effect","match":"ADBE Tint","name":"Color Tone Tint","params":{"Map White To":[0.95,0.62,0.22,1.0],"Amount to Tint":22}},{"op":"effect","match":"ADBE Sharpen","name":"Crisp Sharpen","params":{"Sharpen Amount":8}}]},{"id":"col_153","name":"Cyberpunk Neon Purple/Teal","category":"Color Grading & CC","tag":"Neon","desc":"Futuristic magenta-cyan night grade","ops":[{"op":"effect","match":"ADBE Brightness & Contrast 2","name":"Contrast Grade","params":{"Brightness":-4,"Contrast":30}},{"op":"effect","match":"ADBE HUE SATURATION","name":"Color Saturation","params":{"Master Saturation":35}},{"op":"effect","match":"ADBE Tint","name":"Color Tone Tint","params":{"Map White To":[0.68,0.18,0.92,1.0],"Amount to Tint":22}},{"op":"effect","match":"ADBE Sharpen","name":"Crisp Sharpen","params":{"Sharpen Amount":25}}]},{"id":"col_154","name":"Vintage 1995 VHS Warm","category":"Color Grading & CC","tag":"Retro","desc":"Faded warm analog tape look","ops":[{"op":"effect","match":"ADBE Brightness & Contrast 2","name":"Contrast Grade","params":{"Brightness":-2,"Contrast":-12}},{"op":"effect","match":"ADBE HUE SATURATION","name":"Color Saturation","params":{"Master Saturation":-20}},{"op":"effect","match":"ADBE Tint","name":"Color Tone Tint","params":{"Map White To":[0.95,0.62,0.22,1.0],"Amount to Tint":22}}]},{"id":"col_155","name":"Cold Thriller Detective","category":"Color Grading & CC","tag":"Doc","desc":"Desaturated steel-blue suspense grade","ops":[{"op":"effect","match":"ADBE Brightness & Contrast 2","name":"Contrast Grade","params":{"Brightness":-8,"Contrast":24}},{"op":"effect","match":"ADBE HUE SATURATION","name":"Color Saturation","params":{"Master Saturation":-42}},{"op":"effect","match":"ADBE Tint","name":"Color Tone Tint","params":{"Map White To":[0.18,0.42,0.78,1.0],"Amount to Tint":22}},{"op":"effect","match":"ADBE Sharpen","name":"Crisp Sharpen","params":{"Sharpen Amount":20}}]},{"id":"col_156","name":"Noir High-Contrast B&W","category":"Color Grading & CC","tag":"Cinema","desc":"Dramatic black & white crushed shadows","ops":[{"op":"effect","match":"ADBE Brightness & Contrast 2","name":"Contrast Grade","params":{"Brightness":-6,"Contrast":45}},{"op":"effect","match":"ADBE HUE SATURATION","name":"Color Saturation","params":{"Master Saturation":-100}},{"op":"effect","match":"ADBE Sharpen","name":"Crisp Sharpen","params":{"Sharpen Amount":30}}]},{"id":"col_157","name":"Silver Screen Classic B&W","category":"Color Grading & CC","tag":"Film","desc":"Balanced 1950s monochrome film","ops":[{"op":"effect","match":"ADBE Brightness & Contrast 2","name":"Contrast Grade","params":{"Brightness":2,"Contrast":22}},{"op":"effect","match":"ADBE HUE SATURATION","name":"Color Saturation","params":{"Master Saturation":-100}},{"op":"effect","match":"ADBE Sharpen","name":"Crisp Sharpen","params":{"Sharpen Amount":12}}]},{"id":"col_158","name":"Bleach Bypass Grit","category":"Color Grading & CC","tag":"Cinema","desc":"Desaturated harsh metallic contrast","ops":[{"op":"effect","match":"ADBE Brightness & Contrast 2","name":"Contrast Grade","params":{"Brightness":-7,"Contrast":42}},{"op":"effect","match":"ADBE HUE SATURATION","name":"Color Saturation","params":{"Master Saturation":-55}},{"op":"effect","match":"ADBE Sharpen","name":"Crisp Sharpen","params":{"Sharpen Amount":32}}]},{"id":"col_159","name":"Pastel Soft Dream","category":"Color Grading & CC","tag":"Anime","desc":"Lifted airy pastel tones","ops":[{"op":"effect","match":"ADBE Brightness & Contrast 2","name":"Contrast Grade","params":{"Brightness":12,"Contrast":-16}},{"op":"effect","match":"ADBE HUE SATURATION","name":"Color Saturation","params":{"Master Saturation":12}},{"op":"effect","match":"ADBE Tint","name":"Color Tone Tint","params":{"Map White To":[0.98,0.62,0.8,1.0],"Amount to Tint":22}}]},{"id":"col_160","name":"Horror Sickly Green","category":"Color Grading & CC","tag":"Horror","desc":"Unsettling dark green-tint suspense","ops":[{"op":"effect","match":"ADBE Brightness & Contrast 2","name":"Contrast Grade","params":{"Brightness":-14,"Contrast":30}},{"op":"effect","match":"ADBE HUE SATURATION","name":"Color Saturation","params":{"Master Saturation":-35}},{"op":"effect","match":"ADBE Tint","name":"Color Tone Tint","params":{"Map White To":[0.18,0.85,0.35,1.0],"Amount to Tint":22}},{"op":"effect","match":"ADBE Sharpen","name":"Crisp Sharpen","params":{"Sharpen Amount":20}}]},{"id":"col_161","name":"Desert Mad Max Amber","category":"Color Grading & CC","tag":"Cinema","desc":"Scorching orange-ochre heat grade","ops":[{"op":"effect","match":"ADBE Brightness & Contrast 2","name":"Contrast Grade","params":{"Brightness":4,"Contrast":26}},{"op":"effect","match":"ADBE HUE SATURATION","name":"Color Saturation","params":{"Master Saturation":28}},{"op":"effect","match":"ADBE Tint","name":"Color Tone Tint","params":{"Map White To":[0.95,0.62,0.22,1.0],"Amount to Tint":22}},{"op":"effect","match":"ADBE Sharpen","name":"Crisp Sharpen","params":{"Sharpen Amount":22}}]},{"id":"col_162","name":"Arctic Frozen Blue","category":"Color Grading & CC","tag":"Cinema","desc":"Crisp glacial blue winter look","ops":[{"op":"effect","match":"ADBE Brightness & Contrast 2","name":"Contrast Grade","params":{"Brightness":3,"Contrast":20}},{"op":"effect","match":"ADBE HUE SATURATION","name":"Color Saturation","params":{"Master Saturation":-15}},{"op":"effect","match":"ADBE Tint","name":"Color Tone Tint","params":{"Map White To":[0.18,0.42,0.78,1.0],"Amount to Tint":22}},{"op":"effect","match":"ADBE Sharpen","name":"Crisp Sharpen","params":{"Sharpen Amount":24}}]},{"id":"col_163","name":"Deep Crimson Blood Moon","category":"Color Grading & CC","tag":"AMV","desc":"Intense red-shifted dramatic grade","ops":[{"op":"effect","match":"ADBE Brightness & Contrast 2","name":"Contrast Grade","params":{"Brightness":-8,"Contrast":35}},{"op":"effect","match":"ADBE HUE SATURATION","name":"Color Saturation","params":{"Master Saturation":20}},{"op":"effect","match":"ADBE Tint","name":"Color Tone Tint","params":{"Map White To":[0.95,0.14,0.14,1.0],"Amount to Tint":22}},{"op":"effect","match":"ADBE Sharpen","name":"Crisp Sharpen","params":{"Sharpen Amount":30}}]},{"id":"col_164","name":"Kodak Portra 400 Film","category":"Color Grading & CC","tag":"Film","desc":"Natural warm skin + soft film contrast","ops":[{"op":"effect","match":"ADBE Brightness & Contrast 2","name":"Contrast Grade","params":{"Brightness":4,"Contrast":10}},{"op":"effect","match":"ADBE HUE SATURATION","name":"Color Saturation","params":{"Master Saturation":8}},{"op":"effect","match":"ADBE Tint","name":"Color Tone Tint","params":{"Map White To":[0.95,0.62,0.22,1.0],"Amount to Tint":22}},{"op":"effect","match":"ADBE Sharpen","name":"Crisp Sharpen","params":{"Sharpen Amount":8}}]},{"id":"col_165","name":"Fuji Velvia Vivid","category":"Color Grading & CC","tag":"Film","desc":"Rich emerald greens & deep skies","ops":[{"op":"effect","match":"ADBE Brightness & Contrast 2","name":"Contrast Grade","params":{"Brightness":4,"Contrast":24}},{"op":"effect","match":"ADBE HUE SATURATION","name":"Color Saturation","params":{"Master Saturation":34}},{"op":"effect","match":"ADBE Sharpen","name":"Crisp Sharpen","params":{"Sharpen Amount":16}}]},{"id":"col_166","name":"Kodak 2383 Print Film","category":"Color Grading & CC","tag":"Film","desc":"Rich cinema print density & contrast","ops":[{"op":"effect","match":"ADBE Brightness & Contrast 2","name":"Contrast Grade","params":{"Brightness":-3,"Contrast":30}},{"op":"effect","match":"ADBE HUE SATURATION","name":"Color Saturation","params":{"Master Saturation":14}},{"op":"effect","match":"ADBE Sharpen","name":"Crisp Sharpen","params":{"Sharpen Amount":14}}]},{"id":"col_167","name":"Matte Faded Indie","category":"Color Grading & CC","tag":"Vlog","desc":"Lifted blacks indie film aesthetic","ops":[{"op":"effect","match":"ADBE Brightness & Contrast 2","name":"Contrast Grade","params":{"Brightness":2,"Contrast":-18}},{"op":"effect","match":"ADBE HUE SATURATION","name":"Color Saturation","params":{"Master Saturation":-14}},{"op":"effect","match":"ADBE Sharpen","name":"Crisp Sharpen","params":{"Sharpen Amount":6}}]},{"id":"col_168","name":"High-Key Commercial Bright","category":"Color Grading & CC","tag":"YouTube","desc":"Clean bright studio product look","ops":[{"op":"effect","match":"ADBE Brightness & Contrast 2","name":"Contrast Grade","params":{"Brightness":16,"Contrast":12}},{"op":"effect","match":"ADBE HUE SATURATION","name":"Color Saturation","params":{"Master Saturation":10}},{"op":"effect","match":"ADBE Sharpen","name":"Crisp Sharpen","params":{"Sharpen Amount":22}}]},{"id":"col_169","name":"Low-Key Dramatic Shadow","category":"Color Grading & CC","tag":"Doc","desc":"Deep shadows for dramatic storytelling","ops":[{"op":"effect","match":"ADBE Brightness & Contrast 2","name":"Contrast Grade","params":{"Brightness":-18,"Contrast":36}},{"op":"effect","match":"ADBE HUE SATURATION","name":"Color Saturation","params":{"Master Saturation":-12}},{"op":"effect","match":"ADBE Sharpen","name":"Crisp Sharpen","params":{"Sharpen Amount":18}}]},{"id":"col_170","name":"Sepia Historical Archive","category":"Color Grading & CC","tag":"Doc","desc":"Authentic 1920s antique sepia tone","ops":[{"op":"effect","match":"ADBE Brightness & Contrast 2","name":"Contrast Grade","params":{"Brightness":-2,"Contrast":18}},{"op":"effect","match":"ADBE HUE SATURATION","name":"Color Saturation","params":{"Master Saturation":-80}},{"op":"effect","match":"ADBE Tint","name":"Color Tone Tint","params":{"Map White To":[0.76,0.56,0.34,1.0],"Amount to Tint":75}},{"op":"effect","match":"ADBE Sharpen","name":"Crisp Sharpen","params":{"Sharpen Amount":10}}]},{"id":"col_171","name":"Matrix Digital Green","category":"Color Grading & CC","tag":"VFX","desc":"Iconic green-tinted cyberpunk grade","ops":[{"op":"effect","match":"ADBE Brightness & Contrast 2","name":"Contrast Grade","params":{"Brightness":-6,"Contrast":28}},{"op":"effect","match":"ADBE HUE SATURATION","name":"Color Saturation","params":{"Master Saturation":-10}},{"op":"effect","match":"ADBE Tint","name":"Color Tone Tint","params":{"Map White To":[0.18,0.85,0.35,1.0],"Amount to Tint":22}},{"op":"effect","match":"ADBE Sharpen","name":"Crisp Sharpen","params":{"Sharpen Amount":22}}]},{"id":"col_172","name":"Synthwave 80s Sunset","category":"Color Grading & CC","tag":"Neon","desc":"Hot pink & violet retro outrun grade","ops":[{"op":"effect","match":"ADBE Brightness & Contrast 2","name":"Contrast Grade","params":{"Brightness":3,"Contrast":26}},{"op":"effect","match":"ADBE HUE SATURATION","name":"Color Saturation","params":{"Master Saturation":40}},{"op":"effect","match":"ADBE Tint","name":"Color Tone Tint","params":{"Map White To":[0.68,0.18,0.92,1.0],"Amount to Tint":22}},{"op":"effect","match":"ADBE Sharpen","name":"Crisp Sharpen","params":{"Sharpen Amount":16}}]},{"id":"col_173","name":"Anime Pastel Sky Blue","category":"Color Grading & CC","tag":"Anime","desc":"Makoto Shinkai crisp sky vibrancy","ops":[{"op":"effect","match":"ADBE Brightness & Contrast 2","name":"Contrast Grade","params":{"Brightness":8,"Contrast":18}},{"op":"effect","match":"ADBE HUE SATURATION","name":"Color Saturation","params":{"Master Saturation":32}},{"op":"effect","match":"ADBE Tint","name":"Color Tone Tint","params":{"Map White To":[0.18,0.42,0.78,1.0],"Amount to Tint":22}},{"op":"effect","match":"ADBE Sharpen","name":"Crisp Sharpen","params":{"Sharpen Amount":28}}]},{"id":"col_174","name":"Gaming Montage Neon Pop","category":"Color Grading & CC","tag":"Gaming","desc":"Hyper-saturated sharp esports grade","ops":[{"op":"effect","match":"ADBE Brightness & Contrast 2","name":"Contrast Grade","params":{"Brightness":6,"Contrast":34}},{"op":"effect","match":"ADBE HUE SATURATION","name":"Color Saturation","params":{"Master Saturation":42}},{"op":"effect","match":"ADBE Sharpen","name":"Crisp Sharpen","params":{"Sharpen Amount":40}}]},{"id":"col_175","name":"Natural Skin Rescue","category":"Color Grading & CC","tag":"YouTube","desc":"Gentle lift + clean clarity","ops":[{"op":"effect","match":"ADBE Brightness & Contrast 2","name":"Contrast Grade","params":{"Brightness":6,"Contrast":8}},{"op":"effect","match":"ADBE HUE SATURATION","name":"Color Saturation","params":{"Master Saturation":6}},{"op":"effect","match":"ADBE Sharpen","name":"Crisp Sharpen","params":{"Sharpen Amount":10}}]},{"id":"col_176","name":"Ultra Sharp 4K Detail","category":"Color Grading & CC","tag":"YouTube","desc":"Crisp micro-contrast + unsharp mask","ops":[{"op":"effect","match":"ADBE Brightness & Contrast 2","name":"Contrast Grade","params":{"Brightness":2,"Contrast":16}},{"op":"effect","match":"ADBE HUE SATURATION","name":"Color Saturation","params":{"Master Saturation":8}},{"op":"effect","match":"ADBE Sharpen","name":"Crisp Sharpen","params":{"Sharpen Amount":55}}]},{"id":"col_177","name":"Warm Documentary Interview","category":"Color Grading & CC","tag":"Doc","desc":"Balanced warm studio interview tone","ops":[{"op":"effect","match":"ADBE Brightness & Contrast 2","name":"Contrast Grade","params":{"Brightness":4,"Contrast":14}},{"op":"effect","match":"ADBE HUE SATURATION","name":"Color Saturation","params":{"Master Saturation":8}},{"op":"effect","match":"ADBE Tint","name":"Color Tone Tint","params":{"Map White To":[0.95,0.62,0.22,1.0],"Amount to Tint":22}},{"op":"effect","match":"ADBE Sharpen","name":"Crisp Sharpen","params":{"Sharpen Amount":12}}]},{"id":"col_178","name":"Midnight Street Neon","category":"Color Grading & CC","tag":"Music","desc":"Deep night contrast with glowing highlights","ops":[{"op":"effect","match":"ADBE Brightness & Contrast 2","name":"Contrast Grade","params":{"Brightness":-12,"Contrast":34}},{"op":"effect","match":"ADBE HUE SATURATION","name":"Color Saturation","params":{"Master Saturation":24}},{"op":"effect","match":"ADBE Tint","name":"Color Tone Tint","params":{"Map White To":[0.18,0.42,0.78,1.0],"Amount to Tint":22}},{"op":"effect","match":"ADBE Sharpen","name":"Crisp Sharpen","params":{"Sharpen Amount":24}}]},{"id":"col_179","name":"Vintage 70s Warm Fade","category":"Color Grading & CC","tag":"Film","desc":"Sun-bleached golden retro cinema","ops":[{"op":"effect","match":"ADBE Brightness & Contrast 2","name":"Contrast Grade","params":{"Brightness":4,"Contrast":-10}},{"op":"effect","match":"ADBE HUE SATURATION","name":"Color Saturation","params":{"Master Saturation":-12}},{"op":"effect","match":"ADBE Tint","name":"Color Tone Tint","params":{"Map White To":[0.95,0.62,0.22,1.0],"Amount to Tint":22}}]},{"id":"col_180","name":"Crisp Sports Broadcast","category":"Color Grading & CC","tag":"Sports","desc":"Punchy high-clarity stadium look","ops":[{"op":"effect","match":"ADBE Brightness & Contrast 2","name":"Contrast Grade","params":{"Brightness":8,"Contrast":22}},{"op":"effect","match":"ADBE HUE SATURATION","name":"Color Saturation","params":{"Master Saturation":20}},{"op":"effect","match":"ADBE Sharpen","name":"Crisp Sharpen","params":{"Sharpen Amount":35}}]},{"id":"col_181","name":"Muted Editorial Beige","category":"Color Grading & CC","tag":"Vlog","desc":"Minimalist warm aesthetic vlog tone","ops":[{"op":"effect","match":"ADBE Brightness & Contrast 2","name":"Contrast Grade","params":{"Brightness":3,"Contrast":-8}},{"op":"effect","match":"ADBE HUE SATURATION","name":"Color Saturation","params":{"Master Saturation":-24}},{"op":"effect","match":"ADBE Tint","name":"Color Tone Tint","params":{"Map White To":[0.95,0.62,0.22,1.0],"Amount to Tint":22}},{"op":"effect","match":"ADBE Sharpen","name":"Crisp Sharpen","params":{"Sharpen Amount":8}}]},{"id":"col_182","name":"Dark Emerald Luxury","category":"Color Grading & CC","tag":"Cinema","desc":"Rich jewel-toned dark green luxury","ops":[{"op":"effect","match":"ADBE Brightness & Contrast 2","name":"Contrast Grade","params":{"Brightness":-8,"Contrast":28}},{"op":"effect","match":"ADBE HUE SATURATION","name":"Color Saturation","params":{"Master Saturation":-10}},{"op":"effect","match":"ADBE Tint","name":"Color Tone Tint","params":{"Map White To":[0.18,0.85,0.35,1.0],"Amount to Tint":22}},{"op":"effect","match":"ADBE Sharpen","name":"Crisp Sharpen","params":{"Sharpen Amount":20}}]},{"id":"col_183","name":"Infrared Dream Red","category":"Color Grading & CC","tag":"VFX","desc":"Surreal foliage-red infrared look","ops":[{"op":"effect","match":"ADBE Brightness & Contrast 2","name":"Contrast Grade","params":{"Brightness":2,"Contrast":24}},{"op":"effect","match":"ADBE HUE SATURATION","name":"Color Saturation","params":{"Master Saturation":38}},{"op":"effect","match":"ADBE Tint","name":"Color Tone Tint","params":{"Map White To":[0.95,0.14,0.14,1.0],"Amount to Tint":22}},{"op":"effect","match":"ADBE Sharpen","name":"Crisp Sharpen","params":{"Sharpen Amount":18}}]},{"id":"col_184","name":"Underground Trap Music","category":"Color Grading & CC","tag":"Music","desc":"Hard contrast + cold moody blue","ops":[{"op":"effect","match":"ADBE Brightness & Contrast 2","name":"Contrast Grade","params":{"Brightness":-11,"Contrast":40}},{"op":"effect","match":"ADBE HUE SATURATION","name":"Color Saturation","params":{"Master Saturation":-25}},{"op":"effect","match":"ADBE Tint","name":"Color Tone Tint","params":{"Map White To":[0.18,0.42,0.78,1.0],"Amount to Tint":22}},{"op":"effect","match":"ADBE Sharpen","name":"Crisp Sharpen","params":{"Sharpen Amount":30}}]},{"id":"col_185","name":"Clean Daylight Pop","category":"Color Grading & CC","tag":"Vlog","desc":"Fresh airy daytime color boost","ops":[{"op":"effect","match":"ADBE Brightness & Contrast 2","name":"Contrast Grade","params":{"Brightness":10,"Contrast":12}},{"op":"effect","match":"ADBE HUE SATURATION","name":"Color Saturation","params":{"Master Saturation":18}},{"op":"effect","match":"ADBE Sharpen","name":"Crisp Sharpen","params":{"Sharpen Amount":14}}]},{"id":"col_186","name":"Warm Candlelight Cozy","category":"Color Grading & CC","tag":"Vlog","desc":"Intimate warm tungsten glow","ops":[{"op":"effect","match":"ADBE Brightness & Contrast 2","name":"Contrast Grade","params":{"Brightness":-4,"Contrast":16}},{"op":"effect","match":"ADBE HUE SATURATION","name":"Color Saturation","params":{"Master Saturation":18}},{"op":"effect","match":"ADBE Tint","name":"Color Tone Tint","params":{"Map White To":[0.95,0.62,0.22,1.0],"Amount to Tint":22}},{"op":"effect","match":"ADBE Sharpen","name":"Crisp Sharpen","params":{"Sharpen Amount":6}}]},{"id":"col_187","name":"Toxic Acid Vapor","category":"Color Grading & CC","tag":"AMV","desc":"High-energy neon lime/purple contrast","ops":[{"op":"effect","match":"ADBE Brightness & Contrast 2","name":"Contrast Grade","params":{"Brightness":2,"Contrast":36}},{"op":"effect","match":"ADBE HUE SATURATION","name":"Color Saturation","params":{"Master Saturation":48}},{"op":"effect","match":"ADBE Tint","name":"Color Tone Tint","params":{"Map White To":[0.18,0.85,0.35,1.0],"Amount to Tint":22}},{"op":"effect","match":"ADBE Sharpen","name":"Crisp Sharpen","params":{"Sharpen Amount":30}}]},{"id":"col_188","name":"True Crime Cold Archive","category":"Color Grading & CC","tag":"Doc","desc":"Gritty desaturated newsroom grade","ops":[{"op":"effect","match":"ADBE Brightness & Contrast 2","name":"Contrast Grade","params":{"Brightness":-8,"Contrast":26}},{"op":"effect","match":"ADBE HUE SATURATION","name":"Color Saturation","params":{"Master Saturation":-50}},{"op":"effect","match":"ADBE Tint","name":"Color Tone Tint","params":{"Map White To":[0.18,0.42,0.78,1.0],"Amount to Tint":22}},{"op":"effect","match":"ADBE Sharpen","name":"Crisp Sharpen","params":{"Sharpen Amount":24}}]},{"id":"col_189","name":"Royal Gold & Black","category":"Color Grading & CC","tag":"Cinema","desc":"Luxurious deep black + gold highlights","ops":[{"op":"effect","match":"ADBE Brightness & Contrast 2","name":"Contrast Grade","params":{"Brightness":-10,"Contrast":38}},{"op":"effect","match":"ADBE HUE SATURATION","name":"Color Saturation","params":{"Master Saturation":10}},{"op":"effect","match":"ADBE Tint","name":"Color Tone Tint","params":{"Map White To":[0.95,0.62,0.22,1.0],"Amount to Tint":22}},{"op":"effect","match":"ADBE Sharpen","name":"Crisp Sharpen","params":{"Sharpen Amount":25}}]},{"id":"col_190","name":"Soft Morning Mist","category":"Color Grading & CC","tag":"Cinema","desc":"Cool pastel dawn clarity","ops":[{"op":"effect","match":"ADBE Brightness & Contrast 2","name":"Contrast Grade","params":{"Brightness":8,"Contrast":-12}},{"op":"effect","match":"ADBE HUE SATURATION","name":"Color Saturation","params":{"Master Saturation":-10}},{"op":"effect","match":"ADBE Tint","name":"Color Tone Tint","params":{"Map White To":[0.18,0.42,0.78,1.0],"Amount to Tint":22}},{"op":"effect","match":"ADBE Sharpen","name":"Crisp Sharpen","params":{"Sharpen Amount":6}}]},{"id":"col_191","name":"Hyper-Real HDR Punch","category":"Color Grading & CC","tag":"AMV","desc":"Maximum clarity, saturation & contrast","ops":[{"op":"effect","match":"ADBE Brightness & Contrast 2","name":"Contrast Grade","params":{"Brightness":7,"Contrast":40}},{"op":"effect","match":"ADBE HUE SATURATION","name":"Color Saturation","params":{"Master Saturation":45}},{"op":"effect","match":"ADBE Sharpen","name":"Crisp Sharpen","params":{"Sharpen Amount":60}}]},{"id":"gli_192","name":"RGB Split Chromatic Light","category":"Glitch & Distortion","tag":"AMV","desc":"Subtle clean red/blue edge split","ops":[{"op":"effect","match":"ADBE Optics Compensation","name":"Chromatic Optics","params":{"Field Of View (FOV)":18,"Reverse Lens Distortion":1}}]},{"id":"gli_193","name":"RGB Split Chromatic Heavy","category":"Glitch & Distortion","tag":"AMV","desc":"Strong anime-edit RGB lens dispersion","ops":[{"op":"effect","match":"ADBE Optics Compensation","name":"Chromatic Optics","params":{"Field Of View (FOV)":55,"Reverse Lens Distortion":1}}]},{"id":"gli_194","name":"VHS Tracking Glitch","category":"Glitch & Distortion","tag":"Retro","desc":"Horizontal analog tape tear + noise","ops":[{"op":"effect","match":"ADBE Wave Warp","name":"VHS Wave","params":{"Wave Type":3,"Wave Height":18,"Wave Width":180,"Direction":0,"Wave Speed":3.5}},{"op":"effect","match":"ADBE Noise2","name":"Tape Grain","params":{"Amount of Noise":14}}]},{"id":"gli_195","name":"Liquid Wave Warp","category":"Glitch & Distortion","tag":"Motion","desc":"Smooth flowing underwater sine warp","ops":[{"op":"effect","match":"ADBE Wave Warp","name":"Liquid Wave","params":{"Wave Height":22,"Wave Width":120,"Wave Speed":1.6}}]},{"id":"gli_196","name":"Heat Haze Shimmer","category":"Glitch & Distortion","tag":"VFX","desc":"Rising desert/fire turbulent air distortion","ops":[{"op":"effect","match":"ADBE Turbulent Displace","name":"Heat Haze","params":{"Amount":18,"Size":45}}]},{"id":"gli_197","name":"Energy Aura Ripple","category":"Glitch & Distortion","tag":"AMV","desc":"Fast boiling anime aura displacement","ops":[{"op":"effect","match":"ADBE Turbulent Displace","name":"Aura Ripple","params":{"Amount":42,"Size":32}}]},{"id":"gli_198","name":"Bulge Impact Center","category":"Glitch & Distortion","tag":"Edit","desc":"Punchy center-frame lens bulge","ops":[{"op":"effect","match":"ADBE Bulge","name":"Bulge Impact","params":{"Horizontal Radius":420,"Vertical Radius":420,"Bulge Height":0.65}}]},{"id":"gli_199","name":"Pinch Implosion Center","category":"Glitch & Distortion","tag":"Edit","desc":"Suck-in center-frame pinch distortion","ops":[{"op":"effect","match":"ADBE Bulge","name":"Bulge Impact","params":{"Horizontal Radius":420,"Vertical Radius":420,"Bulge Height":-0.65}}]},{"id":"gli_200","name":"Fish-Eye Action Cam","category":"Glitch & Distortion","tag":"Vlog","desc":"Wide GoPro-style barrel lens warp","ops":[{"op":"effect","match":"CC Lens","name":"CC Lens Fish-Eye","params":{"Size":65,"Convergence":25}}]},{"id":"gli_201","name":"Extreme Crystal Fish-Eye","category":"Glitch & Distortion","tag":"Music","desc":"Rap video hyper-wide circular warp","ops":[{"op":"effect","match":"CC Lens","name":"CC Lens Fish-Eye","params":{"Size":125,"Convergence":25}}]},{"id":"gli_202","name":"Pixelate 8-Bit Retro","category":"Glitch & Distortion","tag":"Retro","desc":"Blocky 8-bit arcade mosaic effect","ops":[{"op":"effect","match":"ADBE Mosaic","name":"Pixel Mosaic","params":{"Horizontal Blocks":48,"Vertical Blocks":27}}]},{"id":"gli_203","name":"Censor Mosaic Blur","category":"Glitch & Distortion","tag":"YouTube","desc":"Clean 24-block censorship pixelation","ops":[{"op":"effect","match":"ADBE Mosaic","name":"Pixel Mosaic","params":{"Horizontal Blocks":24,"Vertical Blocks":13}}]},{"id":"gli_204","name":"CRT Scanlines Overlay","category":"Glitch & Distortion","tag":"Retro","desc":"Classic horizontal TV scanline grid","ops":[{"op":"effect","match":"ADBE Venetian Blinds","name":"CRT Scanlines","params":{"Transition Completion":18,"Direction":90,"Width":14}}]},{"id":"gli_205","name":"Bad TV Signal Static","category":"Glitch & Distortion","tag":"Glitch","desc":"Heavy static noise + horizontal jitter","ops":[{"op":"effect","match":"ADBE Noise2","name":"Noise / Grain","params":{"Amount of Noise":45}}]},{"id":"gli_206","name":"Glitch Slice Horizontal","category":"Glitch & Distortion","tag":"Glitch","desc":"Sharp horizontal digital block tear","ops":[{"op":"effect","match":"ADBE Wave Warp","name":"Glitch Slice","params":{"Wave Type":2,"Wave Height":35,"Wave Width":65,"Direction":0,"Wave Speed":6.0}}]},{"id":"gli_207","name":"Glitch Block Corrupted","category":"Glitch & Distortion","tag":"Glitch","desc":"Severe digital datamosh-style tear","ops":[{"op":"effect","match":"ADBE Wave Warp","name":"Glitch Slice","params":{"Wave Type":2,"Wave Height":85,"Wave Width":65,"Direction":0,"Wave Speed":6.0}}]},{"id":"gli_208","name":"Mirror Split Horizontal","category":"Glitch & Distortion","tag":"AMV","desc":"Symmetrical left-right kaleidoscope mirror","ops":[{"op":"effect","match":"ADBE Mirror","name":"Mirror Horizontal","params":{"Reflection Angle":0}}]},{"id":"gli_209","name":"Mirror Split Vertical","category":"Glitch & Distortion","tag":"AMV","desc":"Symmetrical top-bottom reflection","ops":[{"op":"effect","match":"ADBE Mirror","name":"Mirror Vertical","params":{"Reflection Angle":90}}]},{"id":"gli_210","name":"Kaleidoscope 4-Way Tunnel","category":"Glitch & Distortion","tag":"Music","desc":"Trippy 4-mirror music video kaleidoscope","ops":[{"op":"effect","match":"CC Kaleida","name":"CC Kaleida","params":{"Size":48}}]},{"id":"gli_211","name":"Kaleidoscope 8-Way Star","category":"Glitch & Distortion","tag":"Music","desc":"Psychedelic 8-way star reflection","ops":[{"op":"effect","match":"CC Kaleida","name":"CC Kaleida","params":{"Size":48}}]},{"id":"gli_212","name":"Twirl Vortex Spin","category":"Glitch & Distortion","tag":"VFX","desc":"Spiral black-hole center twirl","ops":[{"op":"effect","match":"ADBE Twirl","name":"Twirl Vortex","params":{"Angle":95,"Twirl Radius":45}}]},{"id":"gli_213","name":"Twirl Subtle Swirl","category":"Glitch & Distortion","tag":"Motion","desc":"Gentle artistic 35-degree swirl","ops":[{"op":"effect","match":"ADBE Twirl","name":"Twirl Vortex","params":{"Angle":35,"Twirl Radius":45}}]},{"id":"gli_214","name":"Spherize 3D Bubble","category":"Glitch & Distortion","tag":"Motion","desc":"3D glass-sphere center pop","ops":[{"op":"effect","match":"ADBE Spherize","name":"Spherize 3D","params":{"Radius":180}}]},{"id":"gli_215","name":"Posterize Pop-Art 4 Levels","category":"Glitch & Distortion","tag":"Anime","desc":"Graphic 4-tone cel-shaded posterize","ops":[{"op":"effect","match":"ADBE Posterize","name":"Posterize","params":{"Level":4}}]},{"id":"gli_216","name":"Posterize Comic 6 Levels","category":"Glitch & Distortion","tag":"Anime","desc":"Clean 6-tone anime ink shading","ops":[{"op":"effect","match":"ADBE Posterize","name":"Posterize","params":{"Level":6}}]},{"id":"gli_217","name":"Solarize Psychedelic","category":"Glitch & Distortion","tag":"Music","desc":"Inverted highlight solarization","ops":[{"op":"effect","match":"ADBE Find Edges","name":"Find Edges","params":{"Invert":0}}]},{"id":"gli_218","name":"Sketch Pencil Outline","category":"Glitch & Distortion","tag":"Doc","desc":"Clean black-on-white sketchbook lines","ops":[{"op":"effect","match":"ADBE Find Edges","name":"Find Edges","params":{"Invert":0}}]},{"id":"gli_219","name":"Blueprint Neon Outline","category":"Glitch & Distortion","tag":"Tech","desc":"Glowing inverted technical wireframe","ops":[{"op":"effect","match":"ADBE Find Edges","name":"Find Edges","params":{"Invert":1}},{"op":"effect","match":"ADBE Glo2","name":"Blueprint Glow","params":{"Glow Threshold":40,"Glow Radius":24,"Glow Intensity":1.2}}]},{"id":"gli_220","name":"Halftone Comic Dots","category":"Glitch & Distortion","tag":"Anime","desc":"Stylized halftone graphic texture","ops":[{"op":"effect","match":"ADBE Mosaic","name":"Pixel Mosaic","params":{"Horizontal Blocks":96,"Vertical Blocks":54}}]},{"id":"gli_221","name":"Ripple Water Drop","category":"Glitch & Distortion","tag":"VFX","desc":"Concentric liquid impact ripples","ops":[{"op":"effect","match":"ADBE Ripple","name":"Water Ripple","params":{"Radius":25,"Wave Speed":2.0,"Wave Width":30,"Wave Height":18}}]},{"id":"gli_222","name":"Glass Frost Distortion","category":"Glitch & Distortion","tag":"Motion","desc":"Frosted privacy-glass blur + grain","ops":[{"op":"effect","match":"ADBE Gaussian Blur 2","name":"Frosted Blur","params":{"Blurriness":28}},{"op":"effect","match":"ADBE Noise2","name":"Frost Grain","params":{"Amount of Noise":10}}]},{"id":"gli_223","name":"Chromatic Tunnel Warp","category":"Glitch & Distortion","tag":"AMV","desc":"Polar coordinates circular warp","ops":[{"op":"effect","match":"ADBE Polar Coordinates","name":"Polar Warp","params":{"Interpolation":65}}]},{"id":"gli_224","name":"3D Perspective Tilt Left","category":"Glitch & Distortion","tag":"Motion","desc":"Clean 3D corner-pin card angle left","ops":[{"op":"effect","match":"ADBE Basic 3D","name":"3D Perspective Tilt","params":{"Swivel":-22,"Tilt":5}}]},{"id":"gli_225","name":"3D Perspective Tilt Right","category":"Glitch & Distortion","tag":"Motion","desc":"Clean 3D corner-pin card angle right","ops":[{"op":"effect","match":"ADBE Basic 3D","name":"3D Perspective Tilt","params":{"Swivel":22,"Tilt":5}}]},{"id":"gli_226","name":"Magnify Glass Zoom","category":"Glitch & Distortion","tag":"Doc","desc":"Documentary circular magnifying highlight","ops":[{"op":"effect","match":"ADBE Magnify","name":"Magnifier","params":{"Size":220,"Magnification":160}}]},{"id":"gli_227","name":"Vignette Dark Focus","category":"Glitch & Distortion","tag":"Cinema","desc":"Smooth cinematic corner darkening","ops":[{"op":"effect","match":"CC Vignette","name":"Cinema Vignette","params":{"Amount":65}}]},{"id":"gli_228","name":"Film Grain 16mm Heavy","category":"Glitch & Distortion","tag":"Film","desc":"Authentic gritty 16mm grain texture","ops":[{"op":"effect","match":"ADBE Noise2","name":"Noise / Grain","params":{"Amount of Noise":18}}]},{"id":"gli_229","name":"Film Grain 35mm Fine","category":"Glitch & Distortion","tag":"Film","desc":"Subtle organic 35mm cinema grain","ops":[{"op":"effect","match":"ADBE Noise2","name":"Noise / Grain","params":{"Amount of Noise":8}}]},{"id":"tex_230","name":"Hormozi Pop-In Caption","category":"Text & Captions","tag":"YouTube","desc":"Punchy 0->112->100% scale pop + shadow","ops":[{"op":"keys","prop":"Scale","from":[0,0],"to":[100,100],"dur":0.24,"ease":[18,90]},{"op":"effect","match":"ADBE Drop Shadow","name":"Caption Shadow","params":{"Opacity":215,"Distance":8,"Softness":14}}]},{"id":"tex_231","name":"MrBeast Bold Drop-Shadow","category":"Text & Captions","tag":"YouTube","desc":"Heavy crisp drop shadow + subtle pop","ops":[{"op":"effect","match":"ADBE Drop Shadow","name":"Heavy Drop Shadow","params":{"Opacity":240,"Distance":12,"Softness":18}},{"op":"keys","prop":"Scale","from":[85,85],"to":[100,100],"dur":0.22,"ease":[20,88]}]},{"id":"tex_232","name":"Documentary Fade & Rise","category":"Text & Captions","tag":"Doc","desc":"Clean 40px upward glide + smooth fade","ops":[{"op":"keys","prop":"PosY","from":42,"to":0,"dur":0.45,"ease":[15,85]},{"op":"keys","prop":"Opacity","from":0,"to":100,"dur":0.4,"ease":[20,80]}]},{"id":"tex_233","name":"Cinematic Blur-In Title","category":"Text & Captions","tag":"Cinema","desc":"Focus rack-in from 45px blur + fade","ops":[{"op":"effect","match":"ADBE Gaussian Blur 2","name":"Title Blur","params":{"Blurriness":24}},{"op":"keys","prop":"Opacity","from":0,"to":100,"dur":0.55,"ease":[25,80]}]},{"id":"tex_234","name":"Neon Flicker Sign Title","category":"Text & Captions","tag":"Neon","desc":"Electric cyan glow + realistic tube flicker","ops":[{"op":"effect","match":"ADBE Glo2","name":"Neon Core","params":{"Glow Threshold":45,"Glow Radius":18,"Glow Intensity":1.3,"Glow Colors":2,"Color A":[0.0,0.92,1.0,1.0]}},{"op":"effect","match":"ADBE Glo2","name":"Neon Bloom","params":{"Glow Threshold":55,"Glow Radius":75,"Glow Intensity":0.85,"Glow Colors":2,"Color A":[0.0,0.75,1.0,1.0]}},{"op":"expr","prop":"Opacity","code":"var n=wiggle(12,28); Math.max(55, Math.min(100, n));"}]},{"id":"tex_235","name":"Gold Luxury Emboss Title","category":"Text & Captions","tag":"Cinema","desc":"Golden glow + crisp drop shadow + slow zoom","ops":[{"op":"effect","match":"ADBE Glo2","name":"Gold Shine","params":{"Glow Threshold":55,"Glow Radius":36,"Glow Intensity":0.95,"Glow Colors":2,"Color A":[1.0,0.76,0.18,1.0]}},{"op":"effect","match":"ADBE Drop Shadow","name":"Luxury Shadow","params":{"Opacity":220,"Distance":10,"Softness":20}},{"op":"keys","prop":"Scale","from":[95,95],"to":[104,104],"dur":2.5,"ease":[33,33]}]},{"id":"tex_236","name":"Glitch Stutter Text Entry","category":"Text & Captions","tag":"Glitch","desc":"Jittery 12fps glitch pop-in","ops":[{"op":"expr","prop":"Position","code":"posterizeTime(14); var t=time-inPoint; var d=Math.exp(-t/0.35); wiggle(24, 35*d);"},{"op":"effect","match":"ADBE Wave Warp","name":"Text Glitch","params":{"Wave Type":2,"Wave Height":14,"Wave Width":40,"Direction":0,"Wave Speed":8}}]},{"id":"tex_237","name":"Anime Impact Slam Title","category":"Text & Captions","tag":"AMV","desc":"240% -> 100% slam + heavy shake","ops":[{"op":"keys","prop":"Scale","from":[240,240],"to":[100,100],"dur":0.25,"ease":[85,20]},{"op":"expr","prop":"Position","code":"var t=Math.max(0, time-inPoint-0.24); var d=Math.exp(-t/0.25); wiggle(18, 32*d);"}]},{"id":"tex_238","name":"Smooth Lower-Third Slide Left","category":"Text & Captions","tag":"YouTube","desc":"Professional lower-third slide from left","ops":[{"op":"keys","prop":"PosX","from":-260,"to":0,"dur":0.38,"ease":[16,86]},{"op":"keys","prop":"Opacity","from":0,"to":100,"dur":0.28,"ease":[20,80]}]},{"id":"tex_239","name":"Smooth Lower-Third Slide Right","category":"Text & Captions","tag":"YouTube","desc":"Professional lower-third slide from right","ops":[{"op":"keys","prop":"PosX","from":260,"to":0,"dur":0.38,"ease":[16,86]},{"op":"keys","prop":"Opacity","from":0,"to":100,"dur":0.28,"ease":[20,80]}]},{"id":"tex_240","name":"Elastic Rubber Bounce Pop","category":"Text & Captions","tag":"Motion","desc":"Playful overshoot bounce entrance","ops":[{"op":"keys","prop":"Scale","from":[0,0],"to":[100,100],"dur":0.28,"ease":[15,92]},{"op":"expr","prop":"Scale","code":"var amp=0.06, freq=3.0, decay=5.5; var n=0; if(numKeys>0){n=nearestKey(time).index; if(key(n).time>time) n--;} if(n==0){value}else{var t=time-key(n).time; if(t<1.5){var v=velocityAtTime(key(n).time-thisComp.frameDuration/10); value+v*amp*Math.sin(freq*t*2*Math.PI)/Math.exp(decay*t);}else{value}}"}]},{"id":"tex_241","name":"Whisper Slow Fade-In (1.2s)","category":"Text & Captions","tag":"Cinema","desc":"Gentle documentary title fade","ops":[{"op":"keys","prop":"Opacity","from":0,"to":100,"dur":1.2,"ease":[40,60]}]},{"id":"tex_242","name":"Flash White Reveal Title","category":"Text & Captions","tag":"AMV","desc":"Bright exposure flash into crisp title","ops":[{"op":"effect","match":"ADBE Exposure2","name":"Flash Reveal","params":{"Exposure":2.6}},{"op":"keys","prop":"Opacity","from":0,"to":100,"dur":0.22,"ease":[20,85]}]},{"id":"tex_243","name":"Whip Up Caption Entry","category":"Text & Captions","tag":"Shorts","desc":"Fast vertical whip-in for Reels/Shorts","ops":[{"op":"keys","prop":"PosY","from":180,"to":0,"dur":0.26,"ease":[15,88]},{"op":"effect","match":"ADBE Motion Blur","name":"Whip Blur","params":{"Direction":0,"Blur Length":18}}]},{"id":"tex_244","name":"Whip Down Caption Exit","category":"Text & Captions","tag":"Shorts","desc":"Fast vertical whip-out for Reels/Shorts","ops":[{"op":"keys","prop":"PosY","from":0,"to":180,"dur":0.26,"ease":[88,15]},{"op":"effect","match":"ADBE Motion Blur","name":"Whip Blur","params":{"Direction":0,"Blur Length":18}}]},{"id":"tex_245","name":"3D Swivel Title Reveal","category":"Text & Captions","tag":"Motion","desc":"Basic 3D swivel-in title card","ops":[{"op":"effect","match":"ADBE Basic 3D","name":"3D Swivel","params":{"Swivel":18}},{"op":"keys","prop":"Opacity","from":0,"to":100,"dur":0.35,"ease":[20,80]}]},{"id":"tex_246","name":"Soft Dreamy Glow Caption","category":"Text & Captions","tag":"Vlog","desc":"Warm soft glow + subtle float","ops":[{"op":"effect","match":"ADBE Glo2","name":"Dream Glow","params":{"Glow Threshold":55,"Glow Radius":42,"Glow Intensity":0.75}},{"op":"expr","prop":"Position","code":"wiggle(0.7, 8);"}]},{"id":"tex_247","name":"Horror Blood-Red Tremor","category":"Text & Captions","tag":"Horror","desc":"Red glow + nervous micro-shake","ops":[{"op":"effect","match":"ADBE Glo2","name":"Crimson Glow","params":{"Glow Threshold":45,"Glow Radius":38,"Glow Intensity":1.2,"Glow Colors":2,"Color A":[1.0,0.06,0.06,1.0]}},{"op":"expr","prop":"Position","code":"wiggle(18, 4);"}]},{"id":"tex_248","name":"Retro Arcade Blink Title","category":"Text & Captions","tag":"Retro","desc":"Crisp strobe blink + phosphor glow","ops":[{"op":"effect","match":"ADBE Strobe","name":"Arcade Blink","params":{"Strobe Duration (seconds)":0.08,"Strobe Period (seconds)":0.25}},{"op":"effect","match":"ADBE Glo2","name":"CRT Glow","params":{"Glow Threshold":45,"Glow Radius":22,"Glow Intensity":1.1}}]},{"id":"tex_249","name":"Clean Minimal Fade Up","category":"Text & Captions","tag":"YouTube","desc":"Apple-keynote clean rise + fade","ops":[{"op":"keys","prop":"PosY","from":42,"to":0,"dur":0.45,"ease":[15,85]},{"op":"keys","prop":"Opacity","from":0,"to":100,"dur":0.4,"ease":[20,80]}]},{"id":"tex_250","name":"Punch Scale Emphasis (100->112%)","category":"Text & Captions","tag":"Shorts","desc":"Word emphasis bump for Shorts captions","ops":[{"op":"keys","prop":"Scale","from":[100,100],"to":[112,112],"dur":0.2,"ease":[20,85]}]},{"id":"tex_251","name":"Subtle Floating Title","category":"Text & Captions","tag":"Vlog","desc":"Weightless gentle hover motion","ops":[{"op":"expr","prop":"Position","code":"[value[0], value[1] + Math.sin(time*2.2)*9];"}]},{"id":"tex_252","name":"Deep Shadow Documentary Card","category":"Text & Captions","tag":"Doc","desc":"Strong readable shadow over busy footage","ops":[{"op":"effect","match":"ADBE Drop Shadow","name":"Deep Shadow 1","params":{"Opacity":230,"Distance":6,"Softness":12}},{"op":"effect","match":"ADBE Drop Shadow","name":"Deep Shadow 2","params":{"Opacity":180,"Distance":18,"Softness":42}}]},{"id":"tex_253","name":"Cyberpunk Magenta Title","category":"Text & Captions","tag":"Neon","desc":"Magenta double-glow + slight tilt","ops":[{"op":"effect","match":"ADBE Glo2","name":"Cyber Magenta","params":{"Glow Threshold":45,"Glow Radius":32,"Glow Intensity":1.25,"Glow Colors":2,"Color A":[1.0,0.1,0.8,1.0]}},{"op":"keys","prop":"Rotation","from":-6,"to":0,"dur":0.3,"ease":[18,86]}]},{"id":"tex_254","name":"Crisp Outline Glow White","category":"Text & Captions","tag":"YouTube","desc":"Bright white edge-halo for dark clips","ops":[{"op":"effect","match":"ADBE Glo2","name":"White Halo","params":{"Glow Threshold":40,"Glow Radius":26,"Glow Intensity":0.95}}]},{"id":"tex_255","name":"Spin-In Fun Caption","category":"Text & Captions","tag":"Shorts","desc":"Playful -25\u00b0 -> 0\u00b0 spin + pop","ops":[{"op":"keys","prop":"Scale","from":[0,0],"to":[100,100],"dur":0.3,"ease":[18,88]},{"op":"keys","prop":"Rotation","from":-25,"to":0,"dur":0.3,"ease":[18,88]}]},{"id":"tex_256","name":"Zoom-Through Title Exit","category":"Text & Captions","tag":"Cinema","desc":"Scale 100->260% + fade out into camera","ops":[{"op":"keys","prop":"Scale","from":[100,100],"to":[260,260],"dur":0.4,"ease":[85,20]},{"op":"keys","prop":"Opacity","from":100,"to":0,"dur":0.4,"ease":[85,20]}]},{"id":"tex_257","name":"Wipe Reveal Left->Right","category":"Text & Captions","tag":"Doc","desc":"Clean linear wipe reveal for headlines","ops":[{"op":"effect","match":"ADBE Linear Wipe","name":"Headline Wipe","params":{"Wipe Angle":90,"Feather":20,"Transition Completion":0}}]},{"id":"tex_258","name":"Radial Shine Title Sweep","category":"Text & Captions","tag":"Cinema","desc":"CC Light Sweep glossy metallic shine","ops":[{"op":"effect","match":"CC Light Sweep","name":"Metallic Light Sweep","params":{"Width":45,"Sweep Intensity":75}}]},{"id":"tex_259","name":"Double Shadow Pop Sticker","category":"Text & Captions","tag":"YouTube","desc":"Thick dual-pass sticker drop shadow","ops":[{"op":"effect","match":"ADBE Drop Shadow","name":"Sticker Edge","params":{"Opacity":255,"Distance":4,"Softness":2}},{"op":"effect","match":"ADBE Drop Shadow","name":"Sticker Depth","params":{"Opacity":175,"Distance":14,"Softness":22}}]},{"id":"tex_260","name":"Typewriter Strobe Cursor","category":"Text & Captions","tag":"Doc","desc":"Crisp stepped opacity flicker reveal","ops":[{"op":"effect","match":"ADBE Posterize Time","name":"Stepped Cadence","params":{"Frame Rate":10}},{"op":"keys","prop":"Opacity","from":0,"to":100,"dur":0.45,"ease":[33,33]}]},{"id":"tex_261","name":"Vignette Spotlight Title","category":"Text & Captions","tag":"Cinema","desc":"Soft glow + dramatic drop shadow","ops":[{"op":"effect","match":"ADBE Drop Shadow","name":"Heavy Drop Shadow","params":{"Opacity":240,"Distance":12,"Softness":18}},{"op":"keys","prop":"Scale","from":[85,85],"to":[100,100],"dur":0.22,"ease":[20,88]}]},{"id":"tex_262","name":"Wave Liquid Wavy Text","category":"Text & Captions","tag":"Music","desc":"Smooth groovy wavy text warp","ops":[{"op":"effect","match":"ADBE Wave Warp","name":"Groovy Wave","params":{"Wave Height":10,"Wave Width":90,"Wave Speed":2.0}}]},{"id":"tex_263","name":"Turbulent Hand-Drawn Boil","category":"Text & Captions","tag":"Anime","desc":"Authentic hand-drawn frame-boil wobble","ops":[{"op":"effect","match":"ADBE Turbulent Displace","name":"Hand-Drawn Boil","params":{"Amount":8,"Size":18}},{"op":"effect","match":"ADBE Posterize Time","name":"Boil 8fps","params":{"Frame Rate":8}}]},{"id":"tex_264","name":"Tilt-In News Lower-Third","category":"Text & Captions","tag":"Doc","desc":"Sharp broadcast news entrance","ops":[{"op":"keys","prop":"PosX","from":-260,"to":0,"dur":0.38,"ease":[16,86]},{"op":"keys","prop":"Opacity","from":0,"to":100,"dur":0.28,"ease":[20,80]}]},{"id":"tex_265","name":"Snap Scale Down (160->100%)","category":"Text & Captions","tag":"AMV","desc":"Fast punchy scale-down lock-in","ops":[{"op":"keys","prop":"Scale","from":[160,160],"to":[100,100],"dur":0.24,"ease":[85,20]}]},{"id":"tex_266","name":"Ghost Echo Kinetic Title","category":"Text & Captions","tag":"AMV","desc":"Trailing translucent echo motion text","ops":[{"op":"effect","match":"ADBE Echo","name":"Kinetic Echo","params":{"Echo Time (seconds)":-0.03,"Number Of Echoes":4,"Decay":0.6}}]},{"id":"tex_267","name":"Heat Wave Fire Title","category":"Text & Captions","tag":"VFX","desc":"Orange glow + rising heat distortion","ops":[{"op":"effect","match":"ADBE Glo2","name":"Fire Glow","params":{"Glow Threshold":42,"Glow Radius":32,"Glow Intensity":1.3,"Glow Colors":2,"Color A":[1.0,0.35,0.05,1.0]}},{"op":"effect","match":"ADBE Turbulent Displace","name":"Heat Distortion","params":{"Amount":12,"Size":28}}]},{"id":"tex_268","name":"Ice Crystal Frost Title","category":"Text & Captions","tag":"VFX","desc":"Glacier cyan glow + crisp shadow","ops":[{"op":"effect","match":"ADBE Glo2","name":"Ice Glow","params":{"Glow Threshold":48,"Glow Radius":28,"Glow Intensity":1.15,"Glow Colors":2,"Color A":[0.45,0.9,1.0,1.0]}},{"op":"effect","match":"ADBE Drop Shadow","name":"Ice Shadow","params":{"Opacity":200,"Distance":8,"Softness":16}}]},{"id":"tex_269","name":"Clean End-Screen Fade Out","category":"Text & Captions","tag":"YouTube","desc":"Smooth 0.8s fade-out for end cards","ops":[{"op":"keys","prop":"Opacity","from":100,"to":0,"dur":0.8,"ease":[60,40]}]},{"id":"cam_270","name":"Soft Background Blur (15px)","category":"Camera & Blur FX","tag":"YouTube","desc":"Clean interview/B-roll backdrop blur","ops":[{"op":"effect","match":"ADBE Gaussian Blur 2","name":"Gaussian Blur","params":{"Blurriness":15}}]},{"id":"cam_271","name":"Heavy Frosted Backdrop (48px)","category":"Camera & Blur FX","tag":"Motion","desc":"Deep dreamy blur behind text/UI","ops":[{"op":"effect","match":"ADBE Gaussian Blur 2","name":"Gaussian Blur","params":{"Blurriness":48}}]},{"id":"cam_272","name":"Ultra Bokeh Defocus (95px)","category":"Camera & Blur FX","tag":"Cinema","desc":"Heavy lens defocus backdrop","ops":[{"op":"effect","match":"ADBE Gaussian Blur 2","name":"Gaussian Blur","params":{"Blurriness":95}}]},{"id":"cam_273","name":"Fast Box Blur Clean (22px)","category":"Camera & Blur FX","tag":"Motion","desc":"Ultra-fast smooth box blur","ops":[{"op":"effect","match":"ADBE Box Blur2","name":"Fast Box Blur","params":{"Blur Radius":22}}]},{"id":"cam_274","name":"Directional Speed Blur H","category":"Camera & Blur FX","tag":"AMV","desc":"Horizontal speed-streak blur","ops":[{"op":"effect","match":"ADBE Motion Blur","name":"Directional Blur H","params":{"Direction":90,"Blur Length":40}}]},{"id":"cam_275","name":"Directional Speed Blur V","category":"Camera & Blur FX","tag":"AMV","desc":"Vertical drop speed-streak blur","ops":[{"op":"effect","match":"ADBE Motion Blur","name":"Directional Blur V","params":{"Direction":0,"Blur Length":40}}]},{"id":"cam_276","name":"Radial Zoom Blur Light","category":"Camera & Blur FX","tag":"Edit","desc":"Subtle focus-center radial pull","ops":[{"op":"effect","match":"CC Radial Fast Blur","name":"Radial Zoom Blur","params":{"Amount":22}}]},{"id":"cam_277","name":"Radial Zoom Blur Extreme","category":"Camera & Blur FX","tag":"AMV","desc":"Intense anime speed-lines radial blur","ops":[{"op":"effect","match":"CC Radial Fast Blur","name":"Radial Zoom Blur","params":{"Amount":75}}]},{"id":"cam_278","name":"CC Radial Spin Blur","category":"Camera & Blur FX","tag":"AMV","desc":"Circular rotational spin blur","ops":[{"op":"effect","match":"CC Radial Blur","name":"Radial Spin Blur","params":{"Amount":28}}]},{"id":"cam_279","name":"Tilt-Shift Miniature Blur","category":"Camera & Blur FX","tag":"Cinema","desc":"Selective-focus diorama blur","ops":[{"op":"effect","match":"ADBE Gaussian Blur 2","name":"Gaussian Blur","params":{"Blurriness":18}}]},{"id":"cam_280","name":"Sharpen Crisp Documentary","category":"Camera & Blur FX","tag":"Doc","desc":"Clean 22% detail sharpen","ops":[{"op":"effect","match":"ADBE Sharpen","name":"Sharpen","params":{"Sharpen Amount":22}}]},{"id":"cam_281","name":"Unsharp Mask Pro","category":"Camera & Blur FX","tag":"Cinema","desc":"Broadcast-grade edge clarity","ops":[{"op":"effect","match":"ADBE Unsharp Mask2","name":"Unsharp Mask","params":{"Amount":65,"Radius":2.0}}]},{"id":"cam_282","name":"Drop Shadow Soft Floating Card","category":"Camera & Blur FX","tag":"Motion","desc":"Elevated Apple-style soft UI shadow","ops":[{"op":"effect","match":"ADBE Drop Shadow","name":"Drop Shadow","params":{"Opacity":160,"Distance":18,"Softness":42}}]},{"id":"cam_283","name":"Drop Shadow Crisp Sticker","category":"Camera & Blur FX","tag":"YouTube","desc":"Tight punchy cutout sticker shadow","ops":[{"op":"effect","match":"ADBE Drop Shadow","name":"Drop Shadow","params":{"Opacity":240,"Distance":8,"Softness":6}}]},{"id":"cam_284","name":"Drop Shadow Long Dramatic","category":"Camera & Blur FX","tag":"Doc","desc":"Deep 35px dramatic cast shadow","ops":[{"op":"effect","match":"ADBE Drop Shadow","name":"Drop Shadow","params":{"Opacity":210,"Distance":35,"Softness":32}}]},{"id":"cam_285","name":"Colorama Rainbow Thermal","category":"Camera & Blur FX","tag":"Music","desc":"Psychedelic thermal heat-map effect","ops":[{"op":"effect","match":"ADBE HUE SATURATION","name":"Hue Cycle","params":{"Master Hue":120,"Master Saturation":35}}]},{"id":"cam_286","name":"Hue Shift +45\u00b0 Cool","category":"Camera & Blur FX","tag":"Edit","desc":"Quick +45 degree hue shift","ops":[{"op":"effect","match":"ADBE HUE SATURATION","name":"Hue Shift","params":{"Master Hue":45}}]},{"id":"cam_287","name":"Hue Shift -45\u00b0 Warm","category":"Camera & Blur FX","tag":"Edit","desc":"Quick -45 degree hue shift","ops":[{"op":"effect","match":"ADBE HUE SATURATION","name":"Hue Shift","params":{"Master Hue":-45}}]},{"id":"cam_288","name":"Hue Shift +180\u00b0 Invert Color","category":"Camera & Blur FX","tag":"AMV","desc":"Full complementary color flip","ops":[{"op":"effect","match":"ADBE HUE SATURATION","name":"Hue Shift","params":{"Master Hue":180}}]},{"id":"cam_289","name":"Invert Negative Flash","category":"Camera & Blur FX","tag":"AMV","desc":"Classic anime X-ray negative invert","ops":[{"op":"effect","match":"ADBE Invert","name":"Invert Negative","params":{}}]},{"id":"cam_290","name":"Tritone Cyber Gold/Blue","category":"Camera & Blur FX","tag":"Cinema","desc":"3-color stylized duotone/tritone grade","ops":[{"op":"effect","match":"ADBE Tritone","name":"Tritone Grade","params":{"Midtones":[0.22,0.55,0.88,1.0]}}]},{"id":"cam_291","name":"Threshold Ink Silhouette","category":"Camera & Blur FX","tag":"Anime","desc":"Pure high-contrast manga ink cutout","ops":[{"op":"effect","match":"ADBE Threshold2","name":"Ink Threshold","params":{"Level":128}}]},{"id":"cam_292","name":"Glow + Vignette Cinema Finish","category":"Camera & Blur FX","tag":"Cinema","desc":"Final master polish: soft bloom + vignette","ops":[{"op":"effect","match":"ADBE Glo2","name":"Master Bloom","params":{"Glow Threshold":76,"Glow Radius":55,"Glow Intensity":0.45}},{"op":"effect","match":"CC Vignette","name":"Master Vignette","params":{"Amount":48}}]},{"id":"cam_293","name":"Auto-Contrast Quick Fix","category":"Camera & Blur FX","tag":"YouTube","desc":"Fast balanced levels & contrast boost","ops":[{"op":"effect","match":"ADBE Brightness & Contrast 2","name":"Auto Contrast","params":{"Brightness":10,"Contrast":18}}]},{"id":"cam_294","name":"Exposure +1.0 Stop Lift","category":"Camera & Blur FX","tag":"YouTube","desc":"Quick +1 EV brightness recovery","ops":[{"op":"effect","match":"ADBE Exposure2","name":"Exposure Adjust","params":{"Exposure":1.0}}]},{"id":"cam_295","name":"Exposure -1.0 Stop Darken","category":"Camera & Blur FX","tag":"Doc","desc":"Quick -1 EV dramatic darken","ops":[{"op":"effect","match":"ADBE Exposure2","name":"Exposure Adjust","params":{"Exposure":-1.0}}]},{"id":"cam_296","name":"Mirror Tile 2x2 Grid","category":"Camera & Blur FX","tag":"Music","desc":"4-panel split-screen tile grid","ops":[{"op":"effect","match":"ADBE Tile","name":"Tile Grid","params":{"Output Width":200,"Output Height":200,"Mirror Edges":1}}]},{"id":"cam_297","name":"CC Light Rays Sunbeam","category":"Camera & Blur FX","tag":"Cinema","desc":"Volumetric light rays from center","ops":[{"op":"effect","match":"CC Light Rays","name":"CC Light Rays","params":{"Intensity":65,"Radius":120}}]},{"id":"cam_298","name":"CC Light Sweep Diagonal","category":"Camera & Blur FX","tag":"Motion","desc":"Glossy diagonal sheen sweep","ops":[{"op":"effect","match":"CC Light Sweep","name":"CC Light Sweep","params":{"Width":55,"Sweep Intensity":70}}]},{"id":"cam_299","name":"Simple Choker Matte Clean","category":"Camera & Blur FX","tag":"VFX","desc":"Tighten green-screen/cutout edges","ops":[{"op":"effect","match":"ADBE Simple Choker","name":"Simple Choker","params":{"Choke Matte":2}}]},{"id":"cam_300","name":"Fill Solid Pure White","category":"Camera & Blur FX","tag":"Motion","desc":"Turn any logo/cutout pure white","ops":[{"op":"effect","match":"ADBE Fill","name":"Solid Fill","params":{"Color":[1,1,1,1]}}]},{"id":"cam_301","name":"Fill Solid Pure Black","category":"Camera & Blur FX","tag":"Motion","desc":"Turn any logo/cutout silhouette black","ops":[{"op":"effect","match":"ADBE Fill","name":"Solid Fill","params":{"Color":[0,0,0,1]}}]},{"id":"gra_302","name":"Anime Whip Fast Out","category":"Graph Curves","tag":"AMV","desc":"Ultra-fast snap launch into smooth settle","ops":[{"op":"graph","oi":15,"os":0,"ii":92,"is":0,"kind":"bezier"}]},{"id":"gra_303","name":"Anime Whip Fast In","category":"Graph Curves","tag":"AMV","desc":"Smooth build slamming into hard stop","ops":[{"op":"graph","oi":92,"os":0,"ii":15,"is":0,"kind":"bezier"}]},{"id":"gra_304","name":"Anime Velocity Peak","category":"Graph Curves","tag":"AMV","desc":"Extreme middle-spike speed graph","ops":[{"op":"graph","oi":88,"os":0,"ii":88,"is":0,"kind":"bezier"}]},{"id":"gra_305","name":"Edit Impact Punch","category":"Graph Curves","tag":"Edit","desc":"Instant 95% out-snap for beat cuts","ops":[{"op":"graph","oi":10,"os":0,"ii":95,"is":0,"kind":"bezier"}]},{"id":"gra_306","name":"Edit Smooth Flow","category":"Graph Curves","tag":"Edit","desc":"Silky balanced 75/75 S-curve","ops":[{"op":"graph","oi":75,"os":0,"ii":75,"is":0,"kind":"bezier"}]},{"id":"gra_307","name":"AMV Twixtor Snap","category":"Graph Curves","tag":"AMV","desc":"Hard 96/12 velocity snap","ops":[{"op":"graph","oi":96,"os":0,"ii":12,"is":0,"kind":"bezier"}]},{"id":"gra_308","name":"AMV Float Glide","category":"Graph Curves","tag":"AMV","desc":"Long 82/82 floating drift curve","ops":[{"op":"graph","oi":82,"os":0,"ii":82,"is":0,"kind":"bezier"}]},{"id":"gra_309","name":"Hard Cut Settle","category":"Graph Curves","tag":"YouTube","desc":"Clean 18/85 talking-head zoom settle","ops":[{"op":"graph","oi":18,"os":0,"ii":85,"is":0,"kind":"bezier"}]},{"id":"gra_310","name":"TikTok / Reels Pop","category":"Graph Curves","tag":"Shorts","desc":"Snappy 20/88 pop-in curve","ops":[{"op":"graph","oi":20,"os":0,"ii":88,"is":0,"kind":"bezier"}]},{"id":"gra_311","name":"Linear (No Ease)","category":"Graph Curves","tag":"Basic","desc":"Constant linear velocity","ops":[{"op":"graph","oi":33.33,"os":1,"ii":33.33,"is":1,"kind":"linear"}]},{"id":"gra_312","name":"Hold Keyframe","category":"Graph Curves","tag":"Basic","desc":"Instant step hold interpolation","ops":[{"op":"graph","oi":33.33,"os":0,"ii":33.33,"is":0,"kind":"hold"}]},{"id":"gra_313","name":"Easy Ease (Default 33%)","category":"Graph Curves","tag":"Standard","desc":"Classic After Effects F9 Easy Ease","ops":[{"op":"graph","oi":33.33,"os":0,"ii":33.33,"is":0,"kind":"bezier"}]},{"id":"gra_314","name":"Easy Ease In","category":"Graph Curves","tag":"Standard","desc":"Smooth deceleration into keyframe","ops":[{"op":"graph","oi":33.33,"os":0,"ii":66,"is":0,"kind":"bezier"}]},{"id":"gra_315","name":"Easy Ease Out","category":"Graph Curves","tag":"Standard","desc":"Smooth acceleration out of keyframe","ops":[{"op":"graph","oi":66,"os":0,"ii":33.33,"is":0,"kind":"bezier"}]},{"id":"gra_316","name":"Ease In Sine","category":"Graph Curves","tag":"Standard","desc":"Gentle sinusoidal acceleration","ops":[{"op":"graph","oi":47,"os":0,"ii":15,"is":0,"kind":"bezier"}]},{"id":"gra_317","name":"Ease Out Sine","category":"Graph Curves","tag":"Standard","desc":"Gentle sinusoidal deceleration","ops":[{"op":"graph","oi":15,"os":0,"ii":47,"is":0,"kind":"bezier"}]},{"id":"gra_318","name":"Ease InOut Sine","category":"Graph Curves","tag":"Standard","desc":"Soft balanced sinusoidal S-curve","ops":[{"op":"graph","oi":45,"os":0,"ii":45,"is":0,"kind":"bezier"}]},{"id":"gra_319","name":"Ease In Quad","category":"Graph Curves","tag":"Standard","desc":"Smooth quadratic acceleration","ops":[{"op":"graph","oi":55,"os":0,"ii":15,"is":0,"kind":"bezier"}]},{"id":"gra_320","name":"Ease Out Quad","category":"Graph Curves","tag":"Standard","desc":"Smooth quadratic deceleration","ops":[{"op":"graph","oi":15,"os":0,"ii":55,"is":0,"kind":"bezier"}]},{"id":"gra_321","name":"Ease InOut Quad","category":"Graph Curves","tag":"Standard","desc":"Balanced quadratic S-curve","ops":[{"op":"graph","oi":55,"os":0,"ii":55,"is":0,"kind":"bezier"}]},{"id":"gra_322","name":"Ease In Cubic","category":"Graph Curves","tag":"Standard","desc":"Pronounced cubic launch","ops":[{"op":"graph","oi":66,"os":0,"ii":15,"is":0,"kind":"bezier"}]},{"id":"gra_323","name":"Ease Out Cubic","category":"Graph Curves","tag":"Standard","desc":"Pronounced cubic settle","ops":[{"op":"graph","oi":15,"os":0,"ii":66,"is":0,"kind":"bezier"}]},{"id":"gra_324","name":"Ease InOut Cubic","category":"Graph Curves","tag":"Standard","desc":"Modern UI cubic S-curve","ops":[{"op":"graph","oi":66,"os":0,"ii":66,"is":0,"kind":"bezier"}]},{"id":"gra_325","name":"Ease In Quart","category":"Graph Curves","tag":"Standard","desc":"Strong quartic ramp-up","ops":[{"op":"graph","oi":76,"os":0,"ii":12,"is":0,"kind":"bezier"}]},{"id":"gra_326","name":"Ease Out Quart","category":"Graph Curves","tag":"Standard","desc":"Strong quartic settle","ops":[{"op":"graph","oi":12,"os":0,"ii":76,"is":0,"kind":"bezier"}]},{"id":"gra_327","name":"Ease InOut Quart","category":"Graph Curves","tag":"Standard","desc":"Snappy quartic S-curve","ops":[{"op":"graph","oi":76,"os":0,"ii":76,"is":0,"kind":"bezier"}]},{"id":"gra_328","name":"Ease In Quint","category":"Graph Curves","tag":"Snap","desc":"Sharp quintic acceleration","ops":[{"op":"graph","oi":84,"os":0,"ii":10,"is":0,"kind":"bezier"}]},{"id":"gra_329","name":"Ease Out Quint","category":"Graph Curves","tag":"Snap","desc":"Sharp quintic deceleration","ops":[{"op":"graph","oi":10,"os":0,"ii":84,"is":0,"kind":"bezier"}]},{"id":"gra_330","name":"Ease InOut Quint","category":"Graph Curves","tag":"Snap","desc":"High-contrast quintic S-curve","ops":[{"op":"graph","oi":84,"os":0,"ii":84,"is":0,"kind":"bezier"}]},{"id":"gra_331","name":"Ease In Expo","category":"Graph Curves","tag":"Snap","desc":"Explosive exponential launch","ops":[{"op":"graph","oi":92,"os":0,"ii":8,"is":0,"kind":"bezier"}]},{"id":"gra_332","name":"Ease Out Expo","category":"Graph Curves","tag":"Snap","desc":"Explosive exponential brake","ops":[{"op":"graph","oi":8,"os":0,"ii":92,"is":0,"kind":"bezier"}]},{"id":"gra_333","name":"Ease InOut Expo","category":"Graph Curves","tag":"Snap","desc":"Extreme exponential speed spike","ops":[{"op":"graph","oi":92,"os":0,"ii":92,"is":0,"kind":"bezier"}]},{"id":"gra_334","name":"Ease In Circ","category":"Graph Curves","tag":"Snap","desc":"Tight circular acceleration","ops":[{"op":"graph","oi":82,"os":0,"ii":15,"is":0,"kind":"bezier"}]},{"id":"gra_335","name":"Ease Out Circ","category":"Graph Curves","tag":"Snap","desc":"Tight circular settle","ops":[{"op":"graph","oi":15,"os":0,"ii":82,"is":0,"kind":"bezier"}]},{"id":"gra_336","name":"Ease InOut Circ","category":"Graph Curves","tag":"Snap","desc":"Crisp circular S-curve","ops":[{"op":"graph","oi":80,"os":0,"ii":80,"is":0,"kind":"bezier"}]},{"id":"gra_337","name":"Ultra Snap 98/98","category":"Graph Curves","tag":"Snap","desc":"Maximum razor-sharp speed peak","ops":[{"op":"graph","oi":98,"os":0,"ii":98,"is":0,"kind":"bezier"}]},{"id":"gra_338","name":"Whip Launch 95/5","category":"Graph Curves","tag":"Snap","desc":"Instant rocket takeoff","ops":[{"op":"graph","oi":95,"os":0,"ii":5,"is":0,"kind":"bezier"}]},{"id":"gra_339","name":"Whip Brake 5/95","category":"Graph Curves","tag":"Snap","desc":"Instant magnetic stop","ops":[{"op":"graph","oi":5,"os":0,"ii":95,"is":0,"kind":"bezier"}]},{"id":"gra_340","name":"Overshoot Soft Out","category":"Graph Curves","tag":"Overshoot","desc":"Gentle elastic overshoot settle","ops":[{"op":"graph","oi":25,"os":0.4,"ii":72,"is":-0.35,"kind":"bezier"}]},{"id":"gra_341","name":"Overshoot Punchy Out","category":"Graph Curves","tag":"Overshoot","desc":"Playful cartoon overshoot pop","ops":[{"op":"graph","oi":20,"os":0.5,"ii":68,"is":-0.65,"kind":"bezier"}]},{"id":"gra_342","name":"Anticipation Back In","category":"Graph Curves","tag":"Overshoot","desc":"Pull-back anticipation launch","ops":[{"op":"graph","oi":68,"os":-0.55,"ii":25,"is":0.3,"kind":"bezier"}]},{"id":"gra_343","name":"Elastic Back InOut","category":"Graph Curves","tag":"Overshoot","desc":"Anticipation + overshoot combo","ops":[{"op":"graph","oi":65,"os":-0.45,"ii":65,"is":-0.45,"kind":"bezier"}]},{"id":"gra_344","name":"Spring Pop UI","category":"Graph Curves","tag":"Overshoot","desc":"Apple-style springy UI card pop","ops":[{"op":"graph","oi":18,"os":0.25,"ii":78,"is":-0.45,"kind":"bezier"}]},{"id":"gra_345","name":"Rubber Snap Back","category":"Graph Curves","tag":"Overshoot","desc":"High-energy rubber recoil curve","ops":[{"op":"graph","oi":58,"os":-0.7,"ii":58,"is":-0.7,"kind":"bezier"}]},{"id":"gra_346","name":"Cinema Slow Drift","category":"Graph Curves","tag":"Cinema","desc":"Ultra-gentle documentary ease","ops":[{"op":"graph","oi":40,"os":0.35,"ii":40,"is":0.35,"kind":"bezier"}]},{"id":"gra_347","name":"Documentary Title Glide","category":"Graph Curves","tag":"Doc","desc":"Clean 30/78 editorial settle","ops":[{"op":"graph","oi":30,"os":0,"ii":78,"is":0,"kind":"bezier"}]},{"id":"gra_348","name":"Slow-Mo Valley","category":"Graph Curves","tag":"Cinema","desc":"Fast-edge, slow-middle valley curve","ops":[{"op":"graph","oi":22,"os":1.4,"ii":22,"is":1.4,"kind":"bezier"}]},{"id":"gra_349","name":"Constant Cruise Boost","category":"Graph Curves","tag":"Cinema","desc":"Quick start, steady cruise, quick stop","ops":[{"op":"graph","oi":28,"os":0.85,"ii":28,"is":0.85,"kind":"bezier"}]},{"id":"gra_350","name":"Zero-Velocity Cushion","category":"Graph Curves","tag":"Cinema","desc":"Ultra-soft 86/86 feather cushion","ops":[{"op":"graph","oi":86,"os":0,"ii":86,"is":0,"kind":"bezier"}]}];

  // ---- Minimal ES3 JSON fallback (for older AE ExtendScript engines) ----
  function safeJsonParse(str, fallback) {
    try {
      if (typeof JSON !== "undefined" && JSON.parse) return JSON.parse(str);
      return eval("(" + str + ")");
    } catch (e) {
      return fallback;
    }
  }
  function safeJsonStringify(obj) {
    try {
      if (typeof JSON !== "undefined" && JSON.stringify) return JSON.stringify(obj);
    } catch (e) {}
    if (obj === null) return "null";
    if (typeof obj === "number" || typeof obj === "boolean") return String(obj);
    if (typeof obj === "string") {
      return '"' + obj.replace(/\\/g, "\\\\").replace(/"/g, '\\"').replace(/\n/g, "\\n").replace(/\r/g, "\\r") + '"';
    }
    if (obj instanceof Array) {
      var a = [];
      for (var i = 0; i < obj.length; i++) a.push(safeJsonStringify(obj[i]));
      return "[" + a.join(",") + "]";
    }
    var pairs = [];
    for (var k in obj) {
      if (obj.hasOwnProperty(k)) pairs.push(safeJsonStringify(k) + ":" + safeJsonStringify(obj[k]));
    }
    return "{" + pairs.join(",") + "}";
  }

  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }

  // ---- Persistent Imported Library (.ffx / .xml / .aep) ----
  function loadLibrary() {
    try {
      if (app.settings && app.settings.haveSetting(SETTINGS_SEC, LIB_KEY)) {
        var raw = app.settings.getSetting(SETTINGS_SEC, LIB_KEY);
        var arr = safeJsonParse(raw, []);
        if (arr && arr.length !== undefined) return arr;
      }
    } catch (e) {}
    return [];
  }
  function saveLibrary(arr) {
    try {
      if (app.settings) app.settings.saveSetting(SETTINGS_SEC, LIB_KEY, safeJsonStringify(arr));
    } catch (e) {}
  }

  // ---- Active Comp & Selected Layers Helpers ----
  function getActiveComp() {
    if (!app.project) return null;
    var item = app.project.activeItem;
    if (item && (typeof CompItem === "undefined" || item instanceof CompItem)) return item;
    return null;
  }

  function getSelectedLayers(comp) {
    if (!comp || !comp.selectedLayers) return [];
    var out = [];
    for (var i = 0; i < comp.selectedLayers.length; i++) out.push(comp.selectedLayers[i]);
    return out;
  }

  // ---- Safe Effect Param Setter ----
  function setParamSafe(fx, paramName, val) {
    try {
      var p = fx.property(paramName);
      if (p && p.canSetExpression !== undefined) {
        p.setValue(val);
        return true;
      }
    } catch (e) {}
    // Fallback: case-insensitive scan of effect child properties
    try {
      var target = String(paramName).toLowerCase();
      for (var i = 1; i <= fx.numProperties; i++) {
        var cp = fx.property(i);
        if (cp && cp.name && String(cp.name).toLowerCase() === target) {
          cp.setValue(val);
          return true;
        }
      }
    } catch (e2) {}
    return false;
  }

  // ---- Graph / Keyframe Ease Engine ----
  var LINEAR = (typeof KeyframeInterpolationType !== "undefined") ? KeyframeInterpolationType.LINEAR : 6612;
  var BEZIER = (typeof KeyframeInterpolationType !== "undefined") ? KeyframeInterpolationType.BEZIER : 6613;
  var HOLD   = (typeof KeyframeInterpolationType !== "undefined") ? KeyframeInterpolationType.HOLD   : 6614;

  function applyEaseToSelectedKeys(curve, side) {
    var comp = getActiveComp();
    if (!comp) { alert("Open a composition and select keyframes first."); return 0; }
    var props = comp.selectedProperties || [];
    var count = 0;
    app.beginUndoGroup(PLUGIN_NAME + ": Apply Graph Curve");
    try {
      for (var i = 0; i < props.length; i++) {
        var p = props[i];
        if (!p || !p.selectedKeys || p.selectedKeys.length === 0) continue;
        var keys = p.selectedKeys;
        for (var j = 0; j < keys.length; j++) {
          var k = keys[j];
          try {
            if (curve.kind === "linear") {
              p.setInterpolationTypeAtKey(k, LINEAR, LINEAR);
              count++;
              continue;
            }
            if (curve.kind === "hold") {
              p.setInterpolationTypeAtKey(k, HOLD, HOLD);
              count++;
              continue;
            }
            var curIn = p.keyInTemporalEase(k);
            var curOut = p.keyOutTemporalEase(k);
            var dims = curIn ? curIn.length : 1;
            var newIn = [];
            var newOut = [];
            var inInf = clamp(curve.ii, 0.1, 100);
            var outInf = clamp(curve.oi, 0.1, 100);
            for (var d = 0; d < dims; d++) {
              var oldI = curIn && curIn[d] ? curIn[d] : new KeyframeEase(0, 33.33);
              var oldO = curOut && curOut[d] ? curOut[d] : new KeyframeEase(0, 33.33);
              if (side === "both" || side === "in") {
                newIn.push(new KeyframeEase(curve.is || 0, inInf));
              } else {
                newIn.push(oldI);
              }
              if (side === "both" || side === "out") {
                newOut.push(new KeyframeEase(curve.os || 0, outInf));
              } else {
                newOut.push(oldO);
              }
            }
            p.setInterpolationTypeAtKey(k, BEZIER, BEZIER);
            p.setTemporalEaseAtKey(k, newIn, newOut);
            count++;
          } catch (ek) {}
        }
      }
    } finally {
      app.endUndoGroup();
    }
    return count;
  }

  // ---- Apply a Recipe Preset to Selected Layer(s) ----
  function applyPreset(preset) {
    if (!preset || !preset.ops) return "No preset selected.";
    // If it's a pure graph curve preset, apply directly to selected keyframes!
    if (preset.ops.length === 1 && preset.ops[0].op === "graph") {
      var nKeys = applyEaseToSelectedKeys(preset.ops[0], "both");
      return nKeys > 0
        ? ("Applied curve '" + preset.name + "' to " + nKeys + " keyframe(s).")
        : "Select 1+ keyframes in the timeline to apply graph curves.";
    }

    var comp = getActiveComp();
    if (!comp) return "Open a composition first.";
    var layers = getSelectedLayers(comp);
    if (layers.length === 0) return "Select at least one layer first.";

    var tNow = comp.time || 0;
    var appliedOps = 0;

    app.beginUndoGroup(PLUGIN_NAME + ": " + preset.name);
    try {
      for (var li = 0; li < layers.length; li++) {
        var layer = layers[li];
        var fxGroup = null;
        try { fxGroup = layer.property("ADBE Effect Parade") || layer.effect; } catch (e) {}
        var xform = null;
        try { xform = layer.property("ADBE Transform Group") || layer.transform; } catch (e) {}

        for (var oi = 0; oi < preset.ops.length; oi++) {
          var op = preset.ops[oi];

          if (op.op === "effect" && fxGroup) {
            var fx = null;
            try {
              if (fxGroup.canAddProperty && fxGroup.canAddProperty(op.match)) {
                fx = fxGroup.addProperty(op.match);
              } else {
                fx = fxGroup.addProperty(op.match);
              }
            } catch (eFx) {
              try { fx = fxGroup.addProperty(op.name); } catch (eFx2) { fx = null; }
            }
            if (fx) {
              try { if (op.name) fx.name = op.name; } catch (eNm) {}
              if (op.params) {
                for (var pk in op.params) {
                  if (op.params.hasOwnProperty(pk)) setParamSafe(fx, pk, op.params[pk]);
                }
              }
              appliedOps++;
            }
          } else if (op.op === "expr" && xform) {
            try {
              var ep = xform.property(op.prop);
              if (ep && ep.canSetExpression) {
                ep.expression = op.code;
                appliedOps++;
              }
            } catch (eEx) {}
          } else if (op.op === "keys" && xform) {
            try {
              var propName = (op.prop === "PosX" || op.prop === "PosY") ? "Position" : op.prop;
              var kp = xform.property(propName);
              if (kp) {
                var v0 = op.from, v1 = op.to;
                if (op.prop === "PosX" || op.prop === "PosY") {
                  var cur = kp.valueAtTime ? kp.valueAtTime(tNow, false) : kp.value;
                  var bx = cur[0] || 960, by = cur[1] || 540;
                  if (op.prop === "PosX") {
                    v0 = [bx + op.from, by];
                    v1 = [bx + op.to, by];
                  } else {
                    v0 = [bx, by + op.from];
                    v1 = [bx, by + op.to];
                  }
                  if (cur.length === 3) { v0.push(cur[2]); v1.push(cur[2]); }
                }
                kp.setValueAtTime(tNow, v0);
                kp.setValueAtTime(tNow + (op.dur || 0.4), v1);
                if (op.ease && kp.setTemporalEaseAtKey) {
                  var k1 = kp.nearestKeyIndex ? kp.nearestKeyIndex(tNow) : 1;
                  var k2 = kp.nearestKeyIndex ? kp.nearestKeyIndex(tNow + (op.dur || 0.4)) : 2;
                  var dLen = (kp.keyInTemporalEase && kp.keyInTemporalEase(k1)) ? kp.keyInTemporalEase(k1).length : 1;
                  var eOut1 = [], eIn1 = [], eOut2 = [], eIn2 = [];
                  for (var dd = 0; dd < dLen; dd++) {
                    eIn1.push(new KeyframeEase(0, 33.33));
                    eOut1.push(new KeyframeEase(0, clamp(op.ease[0], 0.1, 100)));
                    eIn2.push(new KeyframeEase(0, clamp(op.ease[1], 0.1, 100)));
                    eOut2.push(new KeyframeEase(0, 33.33));
                  }
                  kp.setTemporalEaseAtKey(k1, eIn1, eOut1);
                  kp.setTemporalEaseAtKey(k2, eIn2, eOut2);
                }
                appliedOps++;
              }
            } catch (eK) {}
          } else if (op.op === "timeremap") {
            try {
              if (layer.canSetTimeRemapEnabled) {
                layer.timeRemapEnabled = true;
                try {
                  if (typeof FrameBlendingType !== "undefined") {
                    layer.frameBlendingType = FrameBlendingType.PIXEL_MOTION;
                  }
                } catch (eFb) {}
                var tr = layer.property("ADBE Time Remapping");
                if (tr) {
                  var base = tr.valueAtTime ? tr.valueAtTime(tNow, false) : tNow;
                  if (op.mode === "freeze") {
                    tr.setValueAtTime(tNow, base);
                    tr.setValueAtTime(tNow + 1.0, base);
                    var kf = tr.nearestKeyIndex ? tr.nearestKeyIndex(tNow) : 1;
                    tr.setInterpolationTypeAtKey(kf, HOLD, HOLD);
                  } else if (op.mode === "slowmo") {
                    tr.setValueAtTime(tNow, base);
                    tr.setValueAtTime(tNow + 2.0, base + 2.0 * (op.speed || 0.25));
                  } else if (op.mode === "velocity") {
                    tr.setValueAtTime(tNow, base);
                    tr.setValueAtTime(tNow + 0.35, base + 0.35 * (op.speed || 3.0));
                    tr.setValueAtTime(tNow + 1.35, base + 0.35 * (op.speed || 3.0) + 0.20);
                  } else if (op.mode === "ramp_out") {
                    tr.setValueAtTime(tNow, base);
                    tr.setValueAtTime(tNow + 0.8, base + 0.16);
                    tr.setValueAtTime(tNow + 1.2, base + 0.16 + 0.4 * (op.speed || 3.0));
                  } else if (op.mode === "beat") {
                    tr.setValueAtTime(tNow, base);
                    tr.setValueAtTime(tNow + 0.25, base + 0.65);
                    tr.setValueAtTime(tNow + 0.75, base + 0.80);
                    tr.setValueAtTime(tNow + 1.0, base + 1.45);
                  } else if (op.mode === "reverse") {
                    tr.setValueAtTime(tNow, base + 1.0);
                    tr.setValueAtTime(tNow + 1.0, Math.max(0, base));
                  }
                  appliedOps++;
                }
              }
            } catch (eTr) {}
          }
        }
      }
    } finally {
      app.endUndoGroup();
    }
    return "Applied '" + preset.name + "' (" + appliedOps + " op(s)) to " + layers.length + " layer(s).";
  }

  // ---- Universal Importer (.ffx / .xml / .aep / .aet / .ecproj) ----
  function getExt(pathStr) {
    var m = String(pathStr).match(/\.([a-zA-Z0-9]+)$/);
    return m ? m[1].toLowerCase() : "";
  }
  function getBaseName(pathStr) {
    var s = String(pathStr).replace(/\\/g, "/");
    var idx = s.lastIndexOf("/");
    return idx >= 0 ? s.substring(idx + 1) : s;
  }

  // Parse simple RivalFX XML preset pack (<preset name="..."> <effect match="..." .../> </preset>)
  function tryParseRivalXml(fileObj) {
    var parsed = [];
    try {
      fileObj.open("r");
      var content = fileObj.read();
      fileObj.close();
      if (!content || content.indexOf("<preset") < 0) return parsed;
      var presetRe = /<preset\s+[^>]*name="([^"]+)"[^>]*>([\s\S]*?)<\/preset>/gi;
      var pm;
      while ((pm = presetRe.exec(content)) !== null) {
        var pname = pm[1];
        var body = pm[2];
        var ops = [];
        var fxRe = /<effect\s+[^>]*match="([^"]+)"[^>]*\/?>/gi;
        var fm;
        while ((fm = fxRe.exec(body)) !== null) {
          ops.push({ op: "effect", match: fm[1], name: fm[1], params: {} });
        }
        var exRe = /<expr\s+[^>]*prop="([^"]+)"[^>]*>([\s\S]*?)<\/expr>/gi;
        var em;
        while ((em = exRe.exec(body)) !== null) {
          ops.push({ op: "expr", prop: em[1], code: em[2] });
        }
        if (ops.length > 0) {
          parsed.push({ name: pname, type: "xml-preset", path: fileObj.fsName || String(fileObj), ops: ops });
        }
      }
    } catch (e) {}
    return parsed;
  }

  function applyImportedItem(item) {
    if (!item) return "Select an imported item first.";
    var ext = item.type || getExt(item.path);

    if (ext === "xml-preset" && item.ops) {
      return applyPreset({ name: item.name, ops: item.ops });
    }

    if (ext === "ffx") {
      var comp = getActiveComp();
      if (!comp) return "Open a composition and select a layer to apply .ffx.";
      var layers = getSelectedLayers(comp);
      if (layers.length === 0) return "Select at least one layer to apply '" + item.name + "'.";
      var f = new File(item.path);
      if (!f.exists) return "File not found: " + item.path;
      app.beginUndoGroup(PLUGIN_NAME + ": Apply FFX " + item.name);
      var ok = 0;
      try {
        for (var i = 0; i < layers.length; i++) {
          if (layers[i].applyPreset) {
            layers[i].applyPreset(f);
            ok++;
          }
        }
      } catch (e) {
        app.endUndoGroup();
        return "Could not apply .ffx: " + String(e);
      }
      app.endUndoGroup();
      return "Applied .ffx '" + item.name + "' to " + ok + " layer(s)!";
    }

    // .xml (FCP/Premiere/AE project XML), .aep, .aet, .ecproj -> Direct Project Import!
    try {
      var pf = new File(item.path);
      if (!pf.exists) return "File not found: " + item.path;
      app.beginUndoGroup(PLUGIN_NAME + ": Import " + item.name);
      var io = new ImportOptions(pf);
      app.project.importFile(io);
      app.endUndoGroup();
      return "Imported '" + item.name + "' directly into Project panel!";
    } catch (eImp) {
      try { app.endUndoGroup(); } catch (e2) {}
      return "Import error: " + String(eImp);
    }
  }

  // ---- Build ScriptUI Panel ----
  function buildUI(thisObj) {
    var win = (thisObj instanceof Panel)
      ? thisObj
      : new Window("palette", PLUGIN_NAME + " v" + PLUGIN_VER, undefined, { resizeable: true });

    win.orientation = "column";
    win.alignChildren = ["fill", "fill"];
    win.spacing = 6;
    win.margins = 8;

    // Header
    var hdr = win.add("group");
    hdr.orientation = "row";
    hdr.alignChildren = ["left", "center"];
    hdr.add("statictext", undefined, PLUGIN_NAME + " v" + PLUGIN_VER + "  |  " + EFFECTS.length + " Effects");

    // Tabbed Panel
    var tabs = win.add("tabbedpanel");
    tabs.alignChildren = ["fill", "fill"];
    tabs.preferredSize = [310, 460];

    // ===============================================================
    // TAB 1: 350+ EFFECTS & PRESETS
    // ===============================================================
    var tabFx = tabs.add("tab", undefined, "Effects (" + EFFECTS.length + ")");
    tabFx.orientation = "column";
    tabFx.alignChildren = ["fill", "top"];
    tabFx.spacing = 5;
    tabFx.margins = 6;

    var searchRow = tabFx.add("group");
    searchRow.alignChildren = ["fill", "center"];
    searchRow.add("statictext", undefined, "Search:");
    var searchBox = searchRow.add("edittext", undefined, "", { name: "searchBox" });
    searchBox.preferredSize = [180, 22];

    var catRow = tabFx.add("group");
    catRow.alignChildren = ["fill", "center"];
    catRow.add("statictext", undefined, "Category:");
    var catDrop = catRow.add("dropdownlist", undefined, CATEGORIES);
    catDrop.selection = 0;

    var fxList = tabFx.add("listbox", undefined, [], { name: "fxList" });
    fxList.preferredSize = [285, 255];

    var fxDesc = tabFx.add("statictext", undefined, "Select an effect and click Apply (or double-click).", { multiline: true });
    fxDesc.preferredSize = [285, 34];

    var fxBtns = tabFx.add("group");
    fxBtns.alignChildren = ["fill", "center"];
    var applyFxBtn = fxBtns.add("button", undefined, "Apply Effect", { name: "applyFx" });
    var removeFxBtn = fxBtns.add("button", undefined, "Clear Layer FX", { name: "clearFx" });

    var filteredFx = [];
    function refreshFxList() {
      var q = String(searchBox.text || "").toLowerCase();
      var c = catDrop.selection ? catDrop.selection.text : "All";
      fxList.removeAll();
      filteredFx = [];
      for (var i = 0; i < EFFECTS.length; i++) {
        var e = EFFECTS[i];
        if (c !== "All" && e.category !== c) continue;
        if (q.length > 0) {
          var hay = (e.name + " " + e.category + " " + e.tag + " " + e.desc).toLowerCase();
          if (hay.indexOf(q) < 0) continue;
        }
        filteredFx.push(e);
        fxList.add("item", "[" + e.tag + "] " + e.name);
      }
      if (fxList.items.length > 0) fxList.selection = 0;
      updateFxDesc();
    }

    function updateFxDesc() {
      if (fxList.selection && filteredFx[fxList.selection.index]) {
        var e = filteredFx[fxList.selection.index];
        fxDesc.text = e.category + " — " + e.desc;
      } else {
        fxDesc.text = "No matching effects found.";
      }
    }

    searchBox.onChanging = refreshFxList;
    searchBox.onChange = refreshFxList;
    catDrop.onChange = refreshFxList;
    fxList.onChange = updateFxDesc;
    fxList.onDoubleClick = function () {
      if (fxList.selection && filteredFx[fxList.selection.index]) {
        statusText.text = applyPreset(filteredFx[fxList.selection.index]);
      }
    };
    applyFxBtn.onClick = function () {
      if (fxList.selection && filteredFx[fxList.selection.index]) {
        statusText.text = applyPreset(filteredFx[fxList.selection.index]);
      }
    };
    removeFxBtn.onClick = function () {
      var comp = getActiveComp();
      var layers = getSelectedLayers(comp);
      if (layers.length === 0) { statusText.text = "Select a layer to clear effects."; return; }
      app.beginUndoGroup(PLUGIN_NAME + ": Clear Effects");
      try {
        for (var i = 0; i < layers.length; i++) {
          var fg = layers[i].property("ADBE Effect Parade");
          if (fg) { while (fg.numProperties > 0) fg.property(1).remove(); }
        }
      } catch (e) {}
      app.endUndoGroup();
      statusText.text = "Cleared effects on " + layers.length + " layer(s).";
    };

    // ===============================================================
    // TAB 2: GRAPH EDITOR (VALUE & SPEED GRAPH + 49 CURVES + BEZIER)
    // ===============================================================
    var tabGraph = tabs.add("tab", undefined, "Graph Editor");
    tabGraph.orientation = "column";
    tabGraph.alignChildren = ["fill", "top"];
    tabGraph.spacing = 5;
    tabGraph.margins = 6;

    var graphCurves = [];
    for (var gi = 0; gi < EFFECTS.length; gi++) {
      if (EFFECTS[gi].category === "Graph Curves") graphCurves.push(EFFECTS[gi]);
    }

    var workingCurve = { oi: 75, os: 0, ii: 75, is: 0, kind: "bezier" };
    var showSpeedGraph = false;

    var gTopRow = tabGraph.add("group");
    gTopRow.alignChildren = ["fill", "center"];
    var gToggleBtn = gTopRow.add("button", undefined, "View: Value Graph", { name: "graphToggle" });
    var gFlipBtn = gTopRow.add("button", undefined, "Flip", { name: "graphFlip" });
    var gMirrorBtn = gTopRow.add("button", undefined, "Mirror", { name: "graphMirror" });

    var gCanvas = tabGraph.add("group");
    gCanvas.preferredSize = [280, 105];
    gCanvas.onDraw = function () {
      var g = this.graphics;
      var w = this.size ? (this.size.width || this.size[0] || 280) : 280;
      var h = this.size ? (this.size.height || this.size[1] || 105) : 105;
      var m = 10;
      var frame = g.newPen(g.PenType.SOLID_COLOR, [0.4, 0.45, 0.55, 0.7], 1);
      var linePen = g.newPen(g.PenType.SOLID_COLOR, [0.28, 0.72, 1.0, 1.0], 2);
      var speedPen = g.newPen(g.PenType.SOLID_COLOR, [1.0, 0.48, 0.25, 1.0], 2);
      g.newPath(); g.rectPath(0, 0, w, h); g.strokePath(frame);

      var oi = clamp(workingCurve.oi, 0.1, 100) / 100;
      var ii = clamp(workingCurve.ii, 0.1, 100) / 100;
      var x1 = oi, y1 = (workingCurve.os || 0) * oi;
      var x2 = 1 - ii, y2 = 1 - (workingCurve.is || 0) * ii;
      var steps = 36;
      g.newPath();
      for (var s = 0; s <= steps; s++) {
        var t = s / steps, u = 1 - t;
        var bx = 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t;
        var by = 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t;
        var px, py;
        if (!showSpeedGraph) {
          px = m + (w - 2 * m) * bx;
          py = h - m - (h - 2 * m) * clamp((by + 0.3) / 1.6, 0, 1);
        } else {
          var dx = 3 * u * u * x1 + 6 * u * t * (x2 - x1) + 3 * t * t * (1 - x2);
          var dy = 3 * u * u * y1 + 6 * u * t * (y2 - y1) + 3 * t * t * (1 - y2);
          var spd = dx > 0.001 ? Math.abs(dy / dx) : 5.0;
          px = m + (w - 2 * m) * bx;
          py = h - m - (h - 2 * m) * clamp(spd / 4.5, 0, 1);
        }
        if (s === 0) g.moveTo(px, py); else g.lineTo(px, py);
      }
      g.strokePath(showSpeedGraph ? speedPen : linePen);
    };

    var gList = tabGraph.add("listbox", undefined, [], { name: "graphList" });
    gList.preferredSize = [280, 150];
    for (var gc = 0; gc < graphCurves.length; gc++) {
      gList.add("item", graphCurves[gc].name);
    }

    var gSideRow = tabGraph.add("group");
    gSideRow.alignChildren = ["fill", "center"];
    gSideRow.add("statictext", undefined, "Apply To:");
    var gSideDrop = gSideRow.add("dropdownlist", undefined, ["Both (In & Out)", "Ease In Only", "Ease Out Only"]);
    gSideDrop.selection = 0;

    var gBezRow = tabGraph.add("group");
    gBezRow.alignChildren = ["fill", "center"];
    gBezRow.add("statictext", undefined, "Bezier:");
    var gBezInput = gBezRow.add("edittext", undefined, "0.75, 0, 0.25, 1", { name: "bezierInput" });
    gBezInput.preferredSize = [130, 22];
    var gBezApplyBtn = gBezRow.add("button", undefined, "Set", { name: "setBezier" });

    var gActRow = tabGraph.add("group");
    gActRow.alignChildren = ["fill", "center"];
    var gApplyBtn = gActRow.add("button", undefined, "Apply Curve", { name: "applyGraph" });
    var gLinearBtn = gActRow.add("button", undefined, "Linear", { name: "graphLinear" });
    var gHoldBtn = gActRow.add("button", undefined, "Hold", { name: "graphHold" });

    function currentSide() {
      if (!gSideDrop.selection) return "both";
      if (gSideDrop.selection.index === 1) return "in";
      if (gSideDrop.selection.index === 2) return "out";
      return "both";
    }

    function redrawGraph() {
      try { gCanvas.notify("onDraw"); } catch (e) {}
    }

    gToggleBtn.onClick = function () {
      showSpeedGraph = !showSpeedGraph;
      gToggleBtn.text = showSpeedGraph ? "View: Speed Graph" : "View: Value Graph";
      redrawGraph();
    };
    gFlipBtn.onClick = function () {
      var ti = workingCurve.ii, ts = workingCurve.is;
      workingCurve.ii = workingCurve.oi; workingCurve.is = workingCurve.os;
      workingCurve.oi = ti; workingCurve.os = ts;
      redrawGraph();
      statusText.text = "Flipped In/Out handles.";
    };
    gMirrorBtn.onClick = function () {
      workingCurve.ii = workingCurve.oi;
      workingCurve.is = workingCurve.os;
      redrawGraph();
      statusText.text = "Mirrored Out handle to In.";
    };
    gList.onChange = function () {
      if (gList.selection && graphCurves[gList.selection.index]) {
        var op = graphCurves[gList.selection.index].ops[0];
        workingCurve = { oi: op.oi, os: op.os, ii: op.ii, is: op.is, kind: op.kind };
        redrawGraph();
        var n = applyEaseToSelectedKeys(workingCurve, currentSide());
        statusText.text = n > 0
          ? ("Applied '" + graphCurves[gList.selection.index].name + "' to " + n + " keyframe(s)!")
          : ("Selected '" + graphCurves[gList.selection.index].name + "' — select keyframes & click Apply.");
      }
    };
    gApplyBtn.onClick = function () {
      var n = applyEaseToSelectedKeys(workingCurve, currentSide());
      statusText.text = n > 0 ? ("Applied curve to " + n + " keyframe(s)!") : "Select keyframes first.";
    };
    gLinearBtn.onClick = function () {
      workingCurve = { oi: 33.33, os: 1, ii: 33.33, is: 1, kind: "linear" };
      redrawGraph();
      var n = applyEaseToSelectedKeys(workingCurve, "both");
      statusText.text = "Set " + n + " keyframe(s) to Linear.";
    };
    gHoldBtn.onClick = function () {
      workingCurve = { oi: 33.33, os: 0, ii: 33.33, is: 0, kind: "hold" };
      redrawGraph();
      var n = applyEaseToSelectedKeys(workingCurve, "both");
      statusText.text = "Set " + n + " keyframe(s) to Hold.";
    };
    gBezApplyBtn.onClick = function () {
      var parts = String(gBezInput.text || "").replace(/cubic-bezier\(|\)/gi, "").split(",");
      if (parts.length === 4) {
        var x1 = parseFloat(parts[0]), y1 = parseFloat(parts[1]);
        var x2 = parseFloat(parts[2]), y2 = parseFloat(parts[3]);
        if (!isNaN(x1) && !isNaN(y1) && !isNaN(x2) && !isNaN(y2)) {
          workingCurve = {
            oi: clamp(x1 * 100, 0.1, 100),
            os: x1 > 0.01 ? (y1 / x1) : 0,
            ii: clamp((1 - x2) * 100, 0.1, 100),
            is: (1 - x2) > 0.01 ? ((1 - y2) / (1 - x2)) : 0,
            kind: "bezier"
          };
          redrawGraph();
          var n = applyEaseToSelectedKeys(workingCurve, currentSide());
          statusText.text = "Applied CSS Bezier (" + x1 + "," + y1 + "," + x2 + "," + y2 + ") to " + n + " key(s).";
          return;
        }
      }
      statusText.text = "Enter 4 numbers like: 0.16, 1, 0.3, 1";
    };

    // ===============================================================
    // TAB 3: UNIVERSAL IMPORTER (.FFX / .XML / .AEP / BATCH FOLDER)
    // ===============================================================
    var tabImp = tabs.add("tab", undefined, "Import (.ffx/.xml)");
    tabImp.orientation = "column";
    tabImp.alignChildren = ["fill", "top"];
    tabImp.spacing = 6;
    tabImp.margins = 6;

    tabImp.add("statictext", undefined, "Import .ffx presets, .xml packs/projects, or .aep files directly into your library:", { multiline: true });

    var impRow1 = tabImp.add("group");
    impRow1.alignChildren = ["fill", "center"];
    var btnImpFfx = impRow1.add("button", undefined, "Import .FFX", { name: "importFfx" });
    var btnImpXml = impRow1.add("button", undefined, "Import .XML", { name: "importXml" });

    var impRow2 = tabImp.add("group");
    impRow2.alignChildren = ["fill", "center"];
    var btnImpProj = impRow2.add("button", undefined, "Import Project (.aep)", { name: "importProj" });
    var btnImpFolder = impRow2.add("button", undefined, "Import Folder", { name: "importFolder" });

    tabImp.add("statictext", undefined, "My Imported Library (Saved Automatically):");
    var libList = tabImp.add("listbox", undefined, [], { name: "libList" });
    libList.preferredSize = [280, 210];

    var libBtns = tabImp.add("group");
    libBtns.alignChildren = ["fill", "center"];
    var btnLibApply = libBtns.add("button", undefined, "Apply / Import Selected", { name: "libApply" });
    var btnLibDel = libBtns.add("button", undefined, "Remove", { name: "libRemove" });

    var importedLib = loadLibrary();

    function refreshLibList() {
      libList.removeAll();
      for (var i = 0; i < importedLib.length; i++) {
        var it = importedLib[i];
        libList.add("item", "[" + String(it.type || "file").toUpperCase() + "] " + it.name);
      }
      if (libList.items.length > 0) libList.selection = 0;
    }

    function addFilesToLibrary(files) {
      if (!files) return 0;
      if (!(files instanceof Array)) files = [files];
      var added = 0;
      for (var i = 0; i < files.length; i++) {
        var f = files[i];
        if (!f) continue;
        var pth = f.fsName || String(f);
        var ext = getExt(pth);
        if (ext === "xml") {
          var xmlPresets = tryParseRivalXml(f);
          if (xmlPresets.length > 0) {
            for (var x = 0; x < xmlPresets.length; x++) {
              importedLib.push(xmlPresets[x]);
              added++;
            }
            continue;
          }
        }
        importedLib.push({ name: getBaseName(pth), type: ext || "file", path: pth });
        added++;
      }
      saveLibrary(importedLib);
      refreshLibList();
      return added;
    }

    btnImpFfx.onClick = function () {
      var picked = File.openDialog("Select After Effects .ffx Preset(s)", "*.ffx", true);
      var n = addFilesToLibrary(picked);
      if (n > 0) statusText.text = "Imported " + n + " .ffx preset(s) into My Library!";
    };
    btnImpXml.onClick = function () {
      var picked = File.openDialog("Select .xml Preset Pack or Project XML", "*.xml", true);
      var n = addFilesToLibrary(picked);
      if (n > 0) statusText.text = "Imported " + n + " .xml item(s) into My Library!";
    };
    btnImpProj.onClick = function () {
      var picked = File.openDialog("Select Project File (.aep / .aet / .ecproj)", "*.aep;*.aet;*.ecproj", true);
      var n = addFilesToLibrary(picked);
      if (n > 0) {
        statusText.text = applyImportedItem(importedLib[importedLib.length - 1]);
      }
    };
    btnImpFolder.onClick = function () {
      var folder = Folder.selectDialog("Select Folder Containing .ffx / .xml Presets");
      if (!folder) return;
      var files = folder.getFiles(function (f) {
        if (!(f instanceof File)) return false;
        var e = getExt(f.name);
        return e === "ffx" || e === "xml" || e === "aep" || e === "aet";
      });
      var n = addFilesToLibrary(files);
      statusText.text = "Batch-imported " + n + " preset(s) from folder!";
    };
    btnLibApply.onClick = function () {
      if (libList.selection && importedLib[libList.selection.index]) {
        statusText.text = applyImportedItem(importedLib[libList.selection.index]);
      }
    };
    libList.onDoubleClick = btnLibApply.onClick;
    btnLibDel.onClick = function () {
      if (libList.selection && importedLib[libList.selection.index]) {
        importedLib.splice(libList.selection.index, 1);
        saveLibrary(importedLib);
        refreshLibList();
        statusText.text = "Removed item from library.";
      }
    };

    // Status bar
    var statusText = win.add("statictext", undefined, "Ready — " + EFFECTS.length + " effects loaded.");
    statusText.preferredSize = [300, 20];

    refreshFxList();
    refreshLibList();

    win.onResizing = win.onResize = function () { this.layout.resize(); };
    if (win instanceof Window) {
      win.center();
      win.show();
    } else {
      win.layout.layout(true);
    }
    return win;
  }

  buildUI(thisObj);
})(this);
