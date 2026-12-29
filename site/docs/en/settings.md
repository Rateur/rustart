---
title: Settings
description: Every setting, what it does and what it costs: the language, starting with Windows, the liquid glass, the hidden games’ password, storage and updates.
---
The settings open from the gear at the top of the screen.

## General

### Language

English or French, or **Same as Windows**. Rustart restarts its window to change it.

### Start with Windows

Rustart opens fullscreen when you sign in to Windows. Off until you turn it on.

### Liquid glass

The glass effect of the panels and buttons, drawn with WebGL. Off, the panels are simply frosted: about 35 MB less memory and 75 MB less video memory, and smoother on a modest PC.

> [!NOTE]
> Measured on version 0.1.0, on a Windows 11 laptop with about 30 games, after going through every screen: Rustart and its WebView2 processes use 196 MB of memory with the liquid glass and 163 MB without it (Task Manager’s Memory column).

## Hidden games

**Change the password** of the hidden games: Rustart asks for the current one, then the new one twice. Only an Argon2 hash of the password is kept.

## Storage

Each drive, with its free space and the games it holds.

## Updates

**Automatic updates**: a new version installs itself when Rustart starts. Rustart asks GitHub for the latest version once at start, while this setting is on. Turn it off and Rustart doesn’t ask.

**Check for an update** asks GitHub now, whatever the setting. If there is a newer version, the same button installs it, and Rustart restarts.

Every update is checked against Rustart’s signature before it installs. An update never installs during a game, and a development build doesn’t update itself.

Installed from the Microsoft Store, Rustart is updated by the Store: it never asks GitHub, and this section has neither the setting nor the button.

The version you run is shown here, with **What’s new**: the changes of each version.

## About

Links to this website, to the source code on GitHub, and to every version on the releases page.
