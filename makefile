NAME = local_time
VERSION = 0_5_5
BUILD_DIR = release
FIREFOX_FILE = $(BUILD_DIR)/$(NAME)_FF_$(VERSION).zip
CHROME_FILE = $(BUILD_DIR)/$(NAME)_CHROME_$(VERSION).zip
COMMON_FILES = browser-polyfill.js core.js content.js background-common.js options.js options.html popup.css
ICONS = icon-512.png icon-128.png button*.png

.DEFAULT_GOAL := build

.PHONY : clean test build
clean:
	rm -rf $(BUILD_DIR)/*

test:
	node --test tests/*.test.js

$(FIREFOX_FILE) : test $(COMMON_FILES) background-firefox.js background-firefox.html $(ICONS) manifest_v2.json LICENSE
	@mkdir -p $(@D)
	rm -f $@
	zip -r9T $@ $(COMMON_FILES) background-firefox.js background-firefox.html $(ICONS) manifest_v2.json LICENSE
	printf "@ manifest_v2.json\n@=manifest.json\n" | zipnote -w $(FIREFOX_FILE)

$(CHROME_FILE) : test $(COMMON_FILES) background-chrome.js $(ICONS) manifest_v3.json LICENSE
	@mkdir -p $(@D)
	rm -f $@
	zip -r9T $@ $(COMMON_FILES) background-chrome.js $(ICONS) manifest_v3.json LICENSE
	printf "@ manifest_v3.json\n@=manifest.json\n" | zipnote -w $(CHROME_FILE)

chrome: $(CHROME_FILE)

firefox: $(FIREFOX_FILE)

.PHONY : build
build: chrome firefox