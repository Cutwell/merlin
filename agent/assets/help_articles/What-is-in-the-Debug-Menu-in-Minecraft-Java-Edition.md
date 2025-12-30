# What is in the Debug Menu in Minecraft: Java Edition?

At first glance looking at the debug menu in Minecraft: Java Edition can be a bit overwhelming. We will break it down for you here to try to simplify things.

## Left Side Information

### #1 - Game Version
Starting from the top left we have the game version. This will also show whether the game is vanilla or using a snapshot.

### #2 - Performance Information
Your current in-game **FPS (Frames per Second)** - useful to see what performance you are achieving currently in-game.

**Letter indicators:**
- **T** followed by **inf** means the framerate is unlimited
- **Fast** or **fancy-clouds** shows your graphics settings
- **B** followed by a number displays the player's biome blend setting

### #3 - Integrated Server
The "Integrated Server" line displays the time it takes for a tick on the integrated server. An integrated server is a server that is integrated into the game itself and runs locally. This is useful for tracking the tick rate of a LAN server measured in milliseconds.

- **tx**: Number of packets sent by the client
- **rx**: Number of packets received by the client

### #4 - Rendering Information

- **C**: The number of chunk sections rendered over the total number of chunk sections in the loaded area
- **D**: Client-side render distance
- **pC**: Pending chunks to be arranged or batched
- **pU**: Pending uploads to your video card
- **aB**: Available buffers to use in the batching process
- **E**: Number of rendered entities over the total number of entities
- **P**: Number of Particles in the world
- **T**: Displays the total number of entities in loading chunks (Mobs, Dropped items)

### #5 - Client Chunk Cache
The most chunks that can be loaded on the client.

### #6 - Server Chunk Cache
Similar in how the client stores chunk cache. Made in mind for LAN connections for server caching.

### #7 - Dimension FC
Shows the current dimension of the player with the counted number of force loaded chunks.

**Example:** `minecraft:overworld FC: 0`
- FC = Force loaded Chunk

### #8 - XYZ Coordinates
The XYZ line is essential for tracking in-game coordinates:

- **X**: The player's current location in blocks East of 0,0 (negative values are to the west)
- **Y**: Player's altitude in blocks tracked by the position of their feet
- **Z**: The Player's location in blocks south of 0,0 (Negative values are to the north)

### #9 - Block Coordinates
The coordinates of the block the player is standing on in X,Y,Z format.

### #10 - Chunk Location
The location of the player within a chunk, and the location of the chunk in the world.

### #11 - Facing Direction
Shows which direction the player is facing in real-time. The two numbers at the end indicate the player's horizontal and vertical rotation.

### #12 - Client Light
Light values where the player's feet are:

1. **First number**: Total light level where the player's feet are
2. **Second number**: Amount of light from the sky at the block the player's feet are on
3. **Third number**: Amount of light from other blocks at the block the player's feet are on

### #13 - Server Light
Same as Client Light but the first number for the total light level does not exist.

### #14 - CH (Client Height)
Displays the highest Y block value that exists at the player's current X/Z coordinates:

- **CH**: Client-side values
- **S**: The Y coordinate of the highest non-air block at the current coordinate
- **M**: The Y coordinate of the highest block at the current X/Z coordinate that has a blocking-motion material or is liquid

### #15 - SH (Server Height)
Same as CH (client-side values) but describes it for the server side:

- **SH**: Server-side values
- **S**: The Y coordinate of the highest non-air block at the current X/Z coordinate
- **O**: The Y coordinate of the highest block at the current X/Z coordinate that has a blocking-motion material
- **M**: The Y coordinate of the highest block at the current X/Z coordinate that has a blocking-motion material or is liquid
- **ML**: The Y coordinate of the highest block at this X/Z coordinate that has a blocking-motion material and is not the 'leaves' block

### #16 - Biome
Shows what biome the player is currently in.

### #17 - Local Difficulty
Shows the difficulty of the chunk the player is in. The second number in parentheses displays the number of in-game days the player has been in the world.

**Difficulty ranges:**
- **Peaceful**: 0.0
- **Easy**: 0.75 to 1.5
- **Normal**: 1.5 to 4.0
- **Hard**: 2.25 to 6.75

### #18 - Sounds
Shows the number of sounds playing:

- **First pair**: Sounds like breaking or placing a block, moving, or burning fire
- **Second pair**: Ambient sounds. The mood in parentheses indicates how close you are to the next cave sound

### #19 - Debug
Tells the player if the debug graphs, or the FPS graphs are visible or not.

### #20 - For Help
Shows a hotkey (F3 + Q) for extra debug information.

## Right Side Information

- **Java**: Represents the version the player is running and whether it is 32bit or 64bit
- **Mem**: Shows the amount of memory that game uses, over the max amount of memory the game can use
- **Allocated**: Shows the amount of memory the game has allocated from the max the game can use, also as a percent
- **CPU**: Shows the players CPU and information regarding it
- **Display**: Shows the resolution of Minecraft as well as the GPU manufacturer, the graphics card, the OpenGL version, and what driver the player uses
