---
title: Privacy
description: What Rustart reads on your PC, what it asks the network for, and what it keeps. It collects nothing: no account, no telemetry, no analytics.
---
Rustart collects nothing: no account, no telemetry, no analytics, no crash reports.

## What it reads

The files each store keeps about the games it installed: Steam’s library folders and manifests, Epic’s manifests and catalogue cache, a copy of GOG Galaxy’s database, each Xbox game’s config, and the profiles table of a copy of Modrinth’s database. Both copies are deleted once read.

> [!NOTE]
> Rustart never reads a store’s login, tokens or cookies, and never touches a game’s process or memory.

## What it asks the network for

- Each game’s artwork, from its store’s servers.
- The genres of Steam and Microsoft Store games, once per game, from their public catalogues.
- The latest version, from GitHub, once at start. The [settings](../settings/#updates) can turn it off. A Rustart from the Microsoft Store never asks.

These servers see your IP address, as with any download.

## What it keeps

Your settings, your favourites, the hidden games with an Argon2 hash of their password (never the password itself), and the time you played each game. All of it stays in Rustart’s folder on this PC.

## This website

This website sets no cookies, keeps nothing in your browser and runs no analytics. Its host, GitHub, logs visitors’ IP addresses for security: see the [legal notice](../legal/).
