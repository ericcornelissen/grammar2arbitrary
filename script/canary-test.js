// SPDX-License-Identifier: Apache-2.0

import { execSync } from "node:child_process";
import * as console from "node:console";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { exit } from "node:process";
import { join } from "node:path";

const canaryDir = await mkdtemp(join(tmpdir(), "canary-"));

const testCases = [
  {
    name: "arbitrary-bash",
    url: "https://gitlab.com/ericcornelissen/arbitrary-bash.git",
    cmd: "node --test --test-name-pattern='syntax' test.js",
  },
  {
    name: "arbitrary-javascript",
    url: "https://gitlab.com/ericcornelissen/arbitrary-javascript.git",
    cmd: "node --test --test-name-pattern='syntax' main.test.js",
  },
];

function execCanary(command) {
  execSync(command, { cwd: canaryDir, stdio: "inherit" });
}

function execHere(command) {
  execSync(command, { cwd: import.meta.dirname, stdio: "inherit" });
}

async function test(subject, cmd) {
  let didError;
  try {
    execHere(`git clone ${subject} ${canaryDir}`);
    execCanary("npm clean-install");
    execCanary("timeout 5s npm run build");
    execCanary(`timeout 5s ${cmd}`);
    execHere("npm link");
    execCanary("npm link @ericcornelissen/grammar2arbitrary");
    execCanary("timeout 5s npm run build");
    execCanary(`timeout 5s ${cmd}`);
  } catch {
    didError = true;
  } finally {
    await rm(canaryDir, { recursive: true, force: true });
  }

  return didError;
}

for (const { name, cmd, url } of testCases) {
  console.log("===", name, "===");
  if (await test(url, cmd)) {
    console.log("===", name, "| FAILURE ===");
    exit(1);
  } else {
    console.log("===", name, "| SUCCESS ===");
  }
}
