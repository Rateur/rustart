---
title: Playing
description: What Rustart does from the moment you press Play to the moment the game ends: the programs it closes, the store that starts the game, and your playtime.
---
When you press **Play**, Rustart takes care of what runs around the game, then steps aside so the game has your PC to itself.

## The programs you chose close

On the home screen, **Programs to close** lists the programs running now, the heaviest first. Those you switch on close when a game starts.

Rustart asks each one to close, as its own close button would, and never forces it. A program that refuses, usually to keep your work, stays open, and Rustart tells you which ones did.

## The store starts the game

Rustart launches every game through its own store, as the game’s shortcut would: never by its `.exe`. It then waits for the game to start: up to five minutes, in case the store updates first or asks you to sign in. If the game never starts, Rustart stops waiting and reopens the programs it closed.

## Rustart steps aside

Once the game has the screen, Rustart closes its own window, so the game gets the memory the interface was using. It waits in the notification area: its icon’s menu can quit the game or open Rustart.

Rustart follows the game through its folder, by the processes running from it. It never touches a game’s process or memory.

## Everything comes back

When the game’s last process ends, Rustart opens again where you were, reopens the programs it closed, and says how long you played.

If Rustart itself was stopped halfway, its next start reopens the programs it had closed.

## Quitting the game

From Rustart, **Quit the game** asks the game to close.

> [!WARNING]
> If the game is still running a few seconds later, Rustart closes it: save your game before you quit it from Rustart.

## Playtime

Rustart counts the time you play each game, and keeps it on your PC. It shows on the home screen, under the game’s name, and the library can sort by it.
