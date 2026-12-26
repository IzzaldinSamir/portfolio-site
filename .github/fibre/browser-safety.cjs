'use strict';

const { createHash } = require('node:crypto');
const { readFileSync } = require('node:fs');
const { createRequire } = require('node:module');

const walletFeature = 'AutofillAiWalletPrivatePasses';
const disableFeatures = '--disable-features=';
const verifiedBundle = '25ccfd330316c795011c727fbdf4b1ebef6d63eb1f2fa02759c7e45eff94f873';

// Keep the other disabled features when adding the Windows blank-password probe workaround.
// Chromium issue 562403601.
function chromiumSafetyArgs(args = [], platform = process.platform) {
  if (platform !== 'win32') return args;
  const features = new Set([walletFeature]);
  const otherArgs = [];
  for (const arg of args) {
    if (arg.startsWith(disableFeatures)) {
      for (const feature of arg.slice(disableFeatures.length).split(',').filter(Boolean)) {
        features.add(feature);
      }
    } else {
      otherArgs.push(arg);
    }
  }
  return [disableFeatures + [...features].join(','), ...otherArgs];
}

function playwrightLaunchOptions(caller, options = {}, platform = process.platform) {
  if (platform !== 'win32') return options;
  if (options.ignoreDefaultArgs === true || options.userDataDir ||
      options.args?.some((arg) => /^--user-data-dir(?:=|$)/i.test(arg))) {
    throw new Error('Portfolio Chromium automation must keep default flags and a fresh Playwright profile.');
  }

  const resolve = createRequire(caller).resolve;
  const bundle = readFileSync(resolve('playwright-core/lib/coreBundle'));
  if (createHash('sha256').update(bundle).digest('hex') !== verifiedBundle) {
    throw new Error('Unverified Playwright Chromium defaults. Use playwright-core 1.66.1 or verify the new bundle before launching.');
  }
  const block = bundle.toString('utf8').match(/disabledFeatures = \[([\s\S]*?)\]\.filter\(Boolean\);/)?.[1];
  const defaults = [...(block ?? '').matchAll(/^\s*"([\w-]+)"[,]?$/gm)].map((match) => match[1]);
  if (!defaults.includes('msForceBrowserSignIn')) throw new Error('Playwright disabled features could not be verified.');

  const stockSwitch = disableFeatures + defaults.join(',');
  return {
    ...options,
    ignoreDefaultArgs: [...new Set([...(options.ignoreDefaultArgs ?? []), stockSwitch])],
    args: chromiumSafetyArgs([stockSwitch, ...(options.args ?? [])], platform),
  };
}

function launchChromium(chromium, caller, options) {
  return chromium.launch(playwrightLaunchOptions(caller, options));
}

function webView2SafetyArgs(args, platform = process.platform) {
  // The portfolio native captures supply only a loopback debugging port.
  return chromiumSafetyArgs([args], platform).join(' ');
}

exports.chromiumSafetyArgs = chromiumSafetyArgs;
exports.playwrightLaunchOptions = playwrightLaunchOptions;
exports.launchChromium = launchChromium;
exports.webView2SafetyArgs = webView2SafetyArgs;
