# CLAUDE.md

This repository contains information and resources related to Claude, an AI assistant developed by Anthropic. Claude is designed to be helpful, harmless, and honest, and it can assist with a variety of tasks including answering questions, generating text, and more.

## Table of Contents

- [Introduction](#introduction)
- [Features](#features)
- [Getting Started](#getting-started)
- [Usage](#usage)
- [Contributing](#contributing)
- [License](#license)       
- [Contact](#contact)

## Introduction

This repository's goal is to create a two-player game named "Gomoku". THe instrutions on the game play are here: 
https://en.wikipedia.org/wiki/Gomoku

There are additional resources provided that research game playing AI agent algorithms. Please read and comprehend PDFs in the doc folder.

## Use Existing Codebase

There is another project written in C'99 that implements the game of Gomoku. The code is available at:
  `$HOME/workspace/Gomokus/gomoku-ansi-c`

I would like to create a Python version of the game, but we don't have support every feature of the C game.

In particular, we should support:

 * Black (or Cross) always starts first
 * Human may choose to play black or white
 * Let's make the UI a responsive single page application using ReactJS
 * The backend should receive api calls for moves by human, and should go into thinking mode to come up with it's own move. 
 * If AI agent is taking more than 60 seconds, stop, and choose the best move so far.
 * You can reuse the minimax evaluation function written in C
 * The backend for this will be an HTTP daemon. Feel free to pick a framework such as Django or something else to support frontend/backend communications.
 * No user registration or login or database is necessary. 
 * When use opens the page they are offered a choice of which color to play.
 * Once they choose, the game begins. 
 * There are two timers on each side: one for black, one for white. 
 * Either players can be human, or human vs AI, or AI vs AI.
 * The game ends when one player gets 5 in a row, or if the board is full (draw).
 * The game should be responsive and fun to play.
 * The code should be well documented and easy to understand.
 * The code should be modular and easy to extend.
 * The code should be tested and have good test coverage.
 * The code should be hosted on GitHub and have a good README file.
 * The code should be licensed under the MIT license.
 * The code should be written in Python 3.13 or higher.
 * The code should be written in a way that is easy to understand and maintain.
 * The code should be written in a way that is easy to extend and modify.
 * If it's possible to speed up the minimax with alpha-beta pruning, using NumPy matric multiplications then do it.
 * When the front-end first renders, the backend generates a unique session ID and passes it to the frontend.
 * Every subsequent API call to the backend includes the session ID token, so that more than one game can be played at once.
 * Please provide unit tests for the backend code.
 * Please use the latest advances in Python languages and best practices
 * Please show how many board positions per second AI is evaluating while deciding the move.
 * The game ends when either one player wins, or there are no more empty spots.
 * Please make the front-end look modern, snappy, and animated. This should feel like a web app from the future.
 * Use uv for dependency management and installing Python..

Please add any questions you may have before starting the work.

## Using `Makefile`

Let's use a top-level `Makefile` to run common tasks, such as tests, starting the backend/frontend combo, and installing dependencies.

## How to Test

Please make sure you are able to start the front-end and backend, and play a game where both opponents are AI.

## Permissions

You can execute any command or code within this project folder. You can install tools via brew or pip if they are missing. 

Please make sure that you can run `make dev` and validate that everything starts.

