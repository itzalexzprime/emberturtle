// EmberTurtle default preferences. These are defaults, not locks: changes the user makes persist.

// Theme and layout
pref("toolkit.legacyUserProfileCustomizations.stylesheets", true);
pref("extensions.activeThemeID", "firefox-compact-dark@mozilla.org");
pref("browser.uidensity", 1);
pref("sidebar.revamp", true);
pref("sidebar.verticalTabs", true);
pref("sidebar.main.tools", "history,bookmarks");
pref("browser.toolbars.bookmarks.visibility", "never");
pref("browser.tabs.firefox-view", false);
pref("sidebar.verticalTabs.dragToPinPromo.dismissed", true);
pref("browser.contextual-password-manager.enabled", false);
pref("browser.urlbar.shortcuts.quickactions", false);
pref("browser.startup.page", 1);

// First run and promos
pref("browser.aboutwelcome.enabled", false);
pref("browser.shell.checkDefaultBrowser", false);
pref("browser.rights.3.shown", true);
pref("browser.messaging-system.whatsNewPanel.enabled", false);
pref("startup.homepage_welcome_url", "");
pref("startup.homepage_welcome_url.additional", "");
pref("browser.startup.homepage_override.mstone", "ignore");
pref("datareporting.policy.firstRunURL", "");

// Privacy
pref("privacy.trackingprotection.enabled", true);
pref("privacy.trackingprotection.socialtracking.enabled", true);
pref("privacy.fingerprintingProtection", true);
pref("privacy.globalprivacycontrol.enabled", true);
pref("privacy.donottrackheader.enabled", true);
pref("network.prefetch-next", false);
pref("network.dns.disablePrefetch", true);
pref("network.predictor.enabled", false);
pref("network.captive-portal-service.enabled", false);
pref("network.connectivity-service.enabled", false);
pref("browser.safebrowsing.downloads.remote.enabled", false);

// Telemetry and reports
pref("datareporting.healthreport.uploadEnabled", false);
pref("datareporting.policy.dataSubmissionEnabled", false);
pref("toolkit.telemetry.enabled", false);
pref("toolkit.telemetry.unified", false);
pref("toolkit.telemetry.archive.enabled", false);
pref("browser.ping-centre.telemetry", false);
pref("browser.newtabpage.activity-stream.feeds.telemetry", false);
pref("browser.newtabpage.activity-stream.telemetry", false);
pref("app.shield.optoutstudies.enabled", false);
pref("app.normandy.enabled", false);
pref("browser.crashReports.unsubmittedCheck.autoSubmit2", false);
pref("breakpad.reportURL", "");

// Bloat: promos, shopping, sponsored, widgets, AI
pref("browser.vpn_promo.enabled", false);
pref("browser.privatebrowsing.vpnpromourl", "");
pref("browser.contentblocking.report.vpn.enabled", false);
pref("browser.contentblocking.report.hide_vpn_banner", true);
pref("browser.contentblocking.report.monitor.enabled", false);
pref("browser.contentblocking.report.lockwise.enabled", false);
pref("browser.promo.focus.enabled", false);
pref("browser.promo.pin.enabled", false);
pref("browser.shopping.experience2023.enabled", false);
pref("browser.newtabpage.activity-stream.showSponsored", false);
pref("browser.newtabpage.activity-stream.showSponsoredTopSites", false);
pref("browser.newtabpage.activity-stream.feeds.section.topstories", false);
pref("browser.newtabpage.activity-stream.showWeather", false);
pref("browser.newtabpage.activity-stream.widgets.system.enabled", false);
pref("browser.urlbar.suggest.quicksuggest.sponsored", false);
pref("browser.urlbar.suggest.quicksuggest.nonsponsored", false);
pref("browser.urlbar.trending.featureGate", false);
pref("browser.urlbar.suggest.trending", false);
pref("extensions.getAddons.showPane", false);
pref("extensions.htmlaboutaddons.recommendations.enabled", false);
pref("browser.ml.enable", false);
pref("browser.ml.chat.enabled", false);
pref("browser.ml.linkPreview.enabled", false);
pref("extensions.ml.enabled", false);

// Remote experiments and onboarding (these contact Mozilla servers)
pref("messaging-system.rsexperimentloader.enabled", false);
pref("nimbus.rollouts.enabled", false);
pref("browser.preonboarding.enabled", false);
pref("browser.ipProtection.enabled", false);

// History and import promos
pref("browser.tabs.firefox-view.importHistory.dismissed", true);
pref("browser.migrate.interactions.history", true);
pref("browser.migrate.preferences-entrypoint.enabled", false);
pref("browser.pocket.enabled", false);
pref("extensions.pocket.enabled", false);
pref("identity.fxaccounts.enabled", false);
pref("browser.newtabpage.activity-stream.discoverystream.enabled", false);
pref("browser.discovery.enabled", false);
pref("extensions.recommendations.hideNotice", true);
pref("extensions.getAddons.cache.enabled", false);
pref("browser.privatebrowsing.promoEnabled", false);
pref("browser.contentblocking.report.show_mobile_app", false);
pref("browser.send_pings", false);
pref("beacon.enabled", false);

// Country lookup for search defaults (contacts location.services.mozilla.com). The search engine is fixed by policy.
pref("browser.region.update.enabled", false);
pref("browser.region.network.url", "");

// Push messages keep a permanent connection to push.services.mozilla.com. Notifications from open tabs still work.
pref("dom.push.connection.enabled", false);

// DRM (Widevine, downloaded from Google) is fetched only after the user allows it on a site that needs it
pref("media.eme.enabled", false);
pref("media.gmp-widevinecdm.allow-chromium-update", false);

// Help, "Learn more" and "What's new" open EmberTurtle's own pages. The help page links on to Mozilla's
// article where a setting comes from Firefox, so nobody lands on Mozilla's site by surprise.
pref("app.support.baseURL", "https://itzalexzprime.github.io/emberturtle/help.html#");
pref("app.feedback.baseURL", "https://github.com/itzalexzprime/emberturtle/issues/new/choose");
pref("app.releaseNotesURL", "https://github.com/itzalexzprime/emberturtle/releases");
pref("app.releaseNotesURL.aboutDialog", "https://github.com/itzalexzprime/emberturtle/releases");
pref("app.update.url.manual", "https://github.com/itzalexzprime/emberturtle/releases/latest");
pref("app.update.url.details", "https://github.com/itzalexzprime/emberturtle/releases");
pref("browser.contentblocking.report.social.url", "https://itzalexzprime.github.io/emberturtle/help.html#social-media-tracking-report");
pref("browser.contentblocking.report.cookie.url", "https://itzalexzprime.github.io/emberturtle/help.html#cross-site-tracking-report");
pref("browser.contentblocking.report.tracker.url", "https://itzalexzprime.github.io/emberturtle/help.html#tracking-content-report");
pref("browser.contentblocking.report.fingerprinter.url", "https://itzalexzprime.github.io/emberturtle/help.html#fingerprinters-report");
pref("browser.contentblocking.report.cryptominer.url", "https://itzalexzprime.github.io/emberturtle/help.html#cryptominers-report");
pref("browser.geolocation.warning.infoURL", "https://itzalexzprime.github.io/emberturtle/help.html");
pref("browser.xr.warning.infoURL", "https://itzalexzprime.github.io/emberturtle/help.html");
pref("browser.lna.warning.infoURL", "https://itzalexzprime.github.io/emberturtle/help.html");
pref("browser.referrals.enabled", false);

// A plain tooltip instead of the large tab preview, which covers the address bar with horizontal tabs
pref("browser.tabs.hoverPreview.enabled", false);

// EmberTurtle appearance. Theme: ember | oled | grey | blue. Accent: auto | ember | amber | green | blue | pink | white
pref("emberturtle.theme", "ember");
pref("emberturtle.accent", "auto");

// EmberTurtle features, each with a switch on the start page (Customize, Features)
pref("emberturtle.feature.clock", true);
pref("emberturtle.feature.clock24", true);
pref("emberturtle.feature.turtle", true);
pref("emberturtle.feature.animations", true);
pref("emberturtle.feature.icons", true);
pref("emberturtle.feature.newtab", true);
pref("emberturtle.feature.workspaces", true);

// Language: English interface (the base Firefox ships English as its built-in fallback)
pref("intl.locale.requested", "en-US");
pref("intl.accept_languages", "en-US, en");
pref("javascript.use_us_english_locale", false);
