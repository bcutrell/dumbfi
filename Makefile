# Open http://localhost:8000
site:
	python3 -m http.server 8000 --directory site

# Needs Node 22 or newer, nothing to install
test:
	node --test site/*/tests/*.test.js site/games/*/test/*.test.js

# Downloads market history and rewrites the game's data file
game-data:
	python3 scripts/build_game_data.py

# Redraws the pixel font
font:
	python3 scripts/build_font.py

.PHONY: site test game-data font
