---
title: Using Rustart
description: The controller, keyboard and mouse controls, the home screen, the library and its hidden games, the Launchers tab, and how to quit Rustart.
---
Rustart is made for a controller from the couch, and works as well with a keyboard and a mouse.

## Controls

| Action | Controller | Keyboard |
|---|---|---|
| Move | D-pad or left stick | Arrow keys |
| Confirm | A | Enter |
| Back; on the home screen, offers to quit | B | Escape |
| Previous or next tab | LB or RB | |
| Quit Rustart (it asks first) | Menu | |

The mouse works too. Moving it hides the controller’s focus; pressing a button brings it back. To type a password or a search with a controller, confirm on the box: its keys open.

## Home

Home shows the game you pick on the shelf at the bottom, **Continue**, with its artwork across the screen, and the interface takes its colours. Under its name: its store, when you last played it, and your time on it.

- **Play** launches the game through its store. [Playing](../playing/) explains what follows.
- **Programs to close** lists the programs running now, the heaviest first. Switch on those that should close when a game starts: they reopen when it ends. The button shows how many you chose.
- **Hide this game** puts it with the hidden games, in the library. **Show this game** brings it back.
- **Add to favourites** pins it to the library’s favourites.
- **Open its folder** opens the game’s folder in File Explorer, when Rustart knows where it is.

A game that isn’t installed shows **Install with** its store instead: Rustart opens the store, and the game installs there.

## Library

The Library holds every game.

- **Filter**: all the games, your favourites, or the hidden games.
- **Launcher**: the games of one store only.
- **Genre**: the games of one genre. Rustart finds the genres on its own, from the stores.
- **Sort**: recently played first, least recently played first, name from A to Z or Z to A, most played first, least played first.
- **Search**: type part of a game’s name.

### Hidden games

The first time you open the hidden games, Rustart asks you to choose a password; then it asks for it each time. Only an Argon2 hash of the password is kept, never the password itself. To change it, go to [Settings](../settings/#hidden-games).

## Launchers

The Launchers tab lists every store installed on your PC, with how many of its games are installed. **Open** opens the store, to install or update a game; a game you install there shows up in Rustart on its own. A store whose games Rustart reads shows its latest game on its tile: **See** opens that game in Rustart. [Supported stores](../stores/) lists the stores that appear here.

## Quitting Rustart

The power button at the top of the screen quits Rustart, after saying so. The controller’s **Menu** button opens it too, as does **Back** on the home screen. Cancel comes first, so pressing Back then Confirm doesn’t quit by mistake. Your launchers and your PC stay as they are.
