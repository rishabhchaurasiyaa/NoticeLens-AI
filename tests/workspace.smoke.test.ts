import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function readJson<T>(relativePath: string): T {
  const fullPath = path.join(rootDir, relativePath);
  return JSON.parse(fs.readFileSync(fullPath, "utf8")) as T;
}

interface PackageManifest {
  name: string;
  private?: boolean;
  type?: string;
  workspaces?: string[];
  engines?: Record<string, string>;
  dependencies?: Record<string, string>;
}

interface LockfileData {
  packages: Record<
    string,
    {
      name?: string;
      version?: string;
      link?: boolean;
      resolved?: string;
    }
  >;
}

describe("Phase 0 monorepo workspace smoke checks", () => {
  it("declares the expected npm workspaces in root package.json", () => {
    const rootPkg = readJson<PackageManifest>("package.json");

    expect(rootPkg.name).toBe("noticelens-ai");
    expect(rootPkg.private).toBe(true);
    expect(rootPkg.workspaces).toEqual(["packages/*", "apps/*"]);

    for (const workspaceDir of ["packages/shared", "apps/api", "apps/web"]) {
      const manifestPath = path.join(rootDir, workspaceDir, "package.json");
      expect(fs.existsSync(manifestPath)).toBe(true);
    }
  });

  it("assigns the expected package names and core workspace dependencies", () => {
    const sharedPkg = readJson<PackageManifest>("packages/shared/package.json");
    const apiPkg = readJson<PackageManifest>("apps/api/package.json");
    const webPkg = readJson<PackageManifest>("apps/web/package.json");

    expect(sharedPkg.name).toBe("@noticelens/shared");
    expect(sharedPkg.type).toBe("module");
    expect(sharedPkg.dependencies?.zod).toBe("4.6.7");

    expect(apiPkg.name).toBe("@noticelens/api");
    expect(apiPkg.type).toBe("module");
    expect(apiPkg.engines?.node).toBe(">=22.0.0");
    expect(apiPkg.dependencies?.["@google/genai"]).toBe("3.7.0");
    expect(apiPkg.dependencies?.["@noticelens/shared"]).toBe("*");

    expect(webPkg.name).toBe("@noticelens/web");
    expect(webPkg.type).toBe("module");
    expect(webPkg.dependencies?.["@noticelens/shared"]).toBe("*");
    expect(webPkg.dependencies?.react).toBe("19.3.1");
    expect(webPkg.dependencies?.["react-dom"]).toBe("19.3.1");
  });

  it("links @noticelens/shared cleanly to apps/api and apps/web", async () => {
    const lockfile = readJson<LockfileData>("package-lock.json");
    const sharedLinkEntry = lockfile.packages["node_modules/@noticelens/shared"];

    expect(sharedLinkEntry).toMatchObject({
      link: true,
      resolved: "packages/shared",
    });

    const linkedDir = path.join(rootDir, "node_modules", "@noticelens", "shared");
    const actualSharedDir = fs.realpathSync(path.join(rootDir, "packages", "shared"));

    expect(fs.lstatSync(linkedDir).isSymbolicLink()).toBe(true);
    expect(fs.realpathSync(linkedDir)).toBe(actualSharedDir);

    const apiRequire = createRequire(path.join(rootDir, "apps", "api", "package.json"));
    const webRequire = createRequire(path.join(rootDir, "apps", "web", "package.json"));

    const apiResolvedManifest = fs.realpathSync(
      apiRequire.resolve("@noticelens/shared/package.json"),
    );
    const webResolvedManifest = fs.realpathSync(
      webRequire.resolve("@noticelens/shared/package.json"),
    );
    const apiResolvedEntry = fs.realpathSync(apiRequire.resolve("@noticelens/shared"));
    const webResolvedEntry = fs.realpathSync(webRequire.resolve("@noticelens/shared"));

    expect(path.dirname(apiResolvedManifest)).toBe(actualSharedDir);
    expect(path.dirname(webResolvedManifest)).toBe(actualSharedDir);
    expect(apiResolvedEntry.startsWith(actualSharedDir + path.sep)).toBe(true);
    expect(webResolvedEntry.startsWith(actualSharedDir + path.sep)).toBe(true);

    const sharedMod = (await import("@noticelens/shared")) as {
      SHARED_WORKSPACE_READY?: boolean;
    };
    expect(sharedMod.SHARED_WORKSPACE_READY).toBe(true);
  });
});
