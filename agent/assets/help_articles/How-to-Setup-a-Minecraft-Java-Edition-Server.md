# How to Setup a Minecraft: Java Edition Server

**Note:** This guide shows you how to set up and configure a Minecraft Server. However, doing this requires changing your home network's configuration and is not recommended unless you know what you are doing. If you wish to purchase a small private server for friends, check out Minecraft Realms. If you still wish to set up your own private server, do so at your own risk as we cannot offer support for home networks or privately made servers.

Here is a guide to help you create a server so your friends can join and play together!

## Prerequisites

As a prerequisite, you should make sure you have **Java installed and up to date** on the computer that will host the server so it can run .jar files.

## Step 1: Download the Server

1. Visit [Download the Minecraft: Java Edition server](#)
2. Download the `minecraft_server.1.XX.X.jar` file (The X's will be the current version number)
3. Create a folder on your desktop called **"Minecraft Server"** to keep all your server files
4. Drag over or copy and paste the .jar file into the Minecraft Server folder

## Step 2: Configure Command Prompt

1. Open **Command Prompt** from the start menu
2. Check if Java is installed by typing: `java -version`

## Step 3: Navigate to Server Directory

1. In File Explorer, navigate to your Minecraft Server folder
2. Click on the address bar at the top to reveal the full directory path
3. Copy this address to your clipboard
4. In Command Prompt, type: `cd` then **hit space** and paste the address
5. Press **Enter**

**Example:** `cd C:\Users\Admin\Desktop\Minecraft Server`

## Step 4: First Server Launch

Type the following command manually (without quotation marks):
```
java -jar "name of your jar".jar
```

After running the command, you will notice a failed to load properties error along with failed to load eula.txt. This is expected - you just need to configure these files first.

## Step 5: Accept the EULA

1. Open the `eula.txt` file that was created in your Minecraft Server folder
2. Change `eula=false` to `eula=true`
3. Save the file

## Step 6: Configure Server Properties

1. Find the `server.properties` file in your server folder
2. If it doesn't open as a text file, right-click it and select **"Open with"**
3. Choose your text editor or Notepad

### Important Settings

Here are the core settings to configure:

- **query.port**: The port you need to forward on your router (default: 25565)
- **gamemode**: Set to `survival` or `creative`
- **spawn-protection**: Radius of blocks in spawn that cannot be broken (set to 0 to allow breaking)
- **allow-nether**: Enable or disable the Nether dimension
- **difficulty**: Set to `peaceful`, `easy`, `normal`, or `hard`
- **pvp**: Enable or disable player vs player combat
- **max-players**: Maximum number of players (adjust based on your RAM)
- **level-seed**: Insert a seed for world generation (optional)
- **motd**: Message shown in the Minecraft server browser

For more details on all settings, visit the Server Properties page on the Minecraft Wiki and scroll to "Java Edition".

## Step 7: Launch the Server

Run the launch command again in Command Prompt (repeat steps from Step 4):
```
java -jar "your jar name".jar
```

The server should now be running!

## Step 8: Port Forwarding

You will need to **forward the port** listed in `query.port` (default: 25565) in your router settings.

This process varies by router manufacturer. If you need assistance in forwarding a port, please refer to your router's help site/manual.

## Step 9: Find Your Public IP

1. Search "What is my public IP?" in your browser
2. Look for an **IPv4 address** (only has three decimals and contains only numbers)

**IMPORTANT SECURITY WARNING:**
- Do NOT give out your public IP publicly
- Only share it with people you trust
- Giving your public IP out publicly is a security risk to your home network

## Step 10: Connect to Your Server

### For Other Players:
Enter your public IP address followed by `:25565` into the IP field of the server menu.

**Example:** `12.34.56.78:25565`

### For the Host:
If you are the host, you can connect by either:
- Typing your public IP address, OR
- Simply typing `localhost` if your server is running on the same computer you play Minecraft with
