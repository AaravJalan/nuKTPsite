import React from "react";
import { createRoot } from "react-dom/client";
import { act } from "react";
import { readFileSync } from "fs";
import { resolve } from "path";
import Swal from "sweetalert2";
import AdminPanel from "./AdminPanel";
import { loadAcademicCatalogues, parseAcademicCsv } from "../../Auth/academicCatalogue";
import { profileMajors, profileMinors } from "../Directory/directoryModel";
import { get, update } from "../../../../localPortal/database";

vi.mock("../../Auth/academicCatalogue", async () => ({
  ...(await vi.importActual<typeof import("../../Auth/academicCatalogue")>("../../Auth/academicCatalogue")),
  loadAcademicCatalogues: vi.fn(),
}));

vi.mock("sweetalert2", () => ({
  default: { fire: vi.fn() },
  fire: vi.fn(),
}));

vi.mock("../../../../localPortal/database", () => ({
  ref: (_database: any, path = "") => ({ path }),
  child: (reference: any, path: string) => ({
    path: [reference?.path, path].filter(Boolean).join("/"),
  }),
  get: vi.fn(),
  set: vi.fn(),
  update: vi.fn(),
  remove: vi.fn(),
}));

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

const catalogues = {
  majors: parseAcademicCsv(readFileSync(resolve("public/data/majors.csv"), "utf8")),
  minors: parseAcademicCsv(readFileSync(resolve("public/data/minors.csv"), "utf8")),
};

let dbState: Record<string, any>;
let container: HTMLDivElement | null = null;
let root: ReturnType<typeof createRoot> | null = null;

function readAt(path: string): any {
  const parts = path.split("/").filter(Boolean);
  return parts.reduce((node: any, key: string) => node?.[key], dbState);
}

function writeMerge(path: string, patch: Record<string, any>) {
  const parts = path.split("/").filter(Boolean);
  let node = dbState;
  for (const part of parts) {
    node[part] = node[part] || {};
    node = node[part];
  }
  for (const [key, value] of Object.entries(patch)) {
    if (value === null) {
      delete node[key];
    } else {
      node[key] = value;
    }
  }
}

beforeEach(() => {
  vi.clearAllMocks();
  dbState = {
    public_users: {
      "u-modern": {
        name: "Alice Modern",
        role: "Member",
        year: "Junior",
        major: "Computer Science",
        majors: ["Computer Science"],
        minor: "Psychology",
        minors: ["Psychology"],
      },
      "u-legacy": {
        name: "Bob Legacy",
        role: "Member",
        year: "",
        major: "CS",
        minor: "Econ",
      },
    },
    users: {
      "u-modern": {
        name: "Alice Modern",
        year: "Junior",
        major: "Computer Science",
        majors: ["Computer Science"],
        minor: "Psychology",
        minors: ["Psychology"],
        standing_viewable: true,
        admin: false,
      },
      "u-legacy": {
        name: "Bob Legacy",
        year: "Sophomore",
        major: "CS",
        minor: "Econ",
        standing_viewable: false,
        admin: false,
      },
    },
    allowed_users: {},
  };

  (loadAcademicCatalogues as any).mockResolvedValue(catalogues);
  (Swal.fire as any).mockResolvedValue({ isConfirmed: false });
  (get as any).mockImplementation(async (reference: { path: string }) => {
    const value = readAt(reference.path);
    const copy = value === undefined || value === null ? null : JSON.parse(JSON.stringify(value));
    return { exists: () => copy !== null, val: () => copy };
  });
  (update as any).mockImplementation(async (reference: { path: string }, patch: Record<string, any>) => {
    writeMerge(reference.path, patch);
  });
});

afterEach(() => {
  if (root) act(() => root!.unmount());
  container?.remove();
  root = null;
});

async function mountAdminOnAcademicTab() {
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
  const firebase = { auth: () => ({ currentUser: { uid: "admin-1" } }), functions: () => ({}) };
  await act(async () => {
    root!.render(<AdminPanel firebase={firebase} database={{}} />);
  });
  const academicTab = [...container.querySelectorAll('[role="tab"]')].find((el) =>
    el.textContent?.includes("Academic Info")
  ) as HTMLElement;
  await act(async () => {
    academicTab.click();
  });
}

async function selectMember(uid: string) {
  const select = document.getElementById("academic-member") as HTMLSelectElement;
  await act(async () => {
    select.value = uid;
    select.dispatchEvent(new Event("change", { bubbles: true }));
  });
}

function typeAcademicSearch(id: "major" | "minor", text: string) {
  const input = document.getElementById(id) as HTMLInputElement;
  act(() => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(input, text);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
}

test("admin can rewrite majors and minors arrays and clear legacy strings on both user records", async () => {
  await mountAdminOnAcademicTab();
  await selectMember("u-modern");

  expect((document.getElementById("academic-year") as HTMLInputElement).value).toBe("Junior");
  expect(
    document.getElementById("academic-member")!.closest(".grid")?.contains(document.getElementById("academic-year"))
  ).toBe(true);
  expect(document.getElementById("major")!.closest(".admin-academic-selector")).not.toBeNull();
  expect(document.getElementById("minor")!.closest(".admin-academic-selector")).not.toBeNull();
  expect(container!.querySelector('[aria-label="Remove Computer Science major"]')).not.toBeNull();
  expect(container!.querySelector('[aria-label="Remove Psychology minor"]')).not.toBeNull();
  expect((document.getElementById("major") as HTMLInputElement).placeholder).toBe("Search majors…");
  expect((document.getElementById("minor") as HTMLInputElement).placeholder).toBe("Search minors…");

  typeAcademicSearch("major", "econ");
  act(() => {
    (container!.querySelector('#major-options [role="option"]') as HTMLElement).click();
  });
  act(() => {
    (container!.querySelector('[aria-label="Remove Computer Science major"]') as HTMLElement).click();
  });

  typeAcademicSearch("minor", "data science");
  act(() => {
    (container!.querySelector('#minor-options [role="option"]') as HTMLElement).click();
  });
  act(() => {
    (container!.querySelector('[aria-label="Remove Psychology minor"]') as HTMLElement).click();
  });

  const saveButton = [...container!.querySelectorAll("button")].find((b) =>
    b.textContent?.includes("Update Academic Info")
  ) as HTMLButtonElement;
  await act(async () => {
    saveButton.click();
  });

  expect(update).toHaveBeenCalledWith(
    { path: "users/u-modern" },
    { year: "Junior", majors: ["Economics"], major: null, minors: ["Data Science"], minor: null }
  );
  expect(update).toHaveBeenCalledWith(
    { path: "public_users/u-modern" },
    { year: "Junior", majors: ["Economics"], major: null, minors: ["Data Science"], minor: null }
  );
  expect(dbState["public_users"]["u-modern"]).not.toHaveProperty("major");
  expect(dbState["public_users"]["u-modern"]).not.toHaveProperty("minor");
  expect(profileMajors(dbState["public_users"]["u-modern"])).toBe("Economics");
  expect(profileMinors(dbState["public_users"]["u-modern"])).toBe("Data Science");
  expect(Swal.fire).toHaveBeenLastCalledWith(
    expect.objectContaining({ icon: "success", title: "Updated" })
  );
});

test("unconfirmed draft search text blocks save; legacy major and minor surface in queries and respect standing_viewable", async () => {
  await mountAdminOnAcademicTab();
  await selectMember("u-legacy");

  expect((document.getElementById("academic-year") as HTMLInputElement).value).toBe("Sophomore");
  expect((document.getElementById("major") as HTMLInputElement).value).toBe("CS");
  expect((document.getElementById("minor") as HTMLInputElement).value).toBe("Econ");

  const saveButton = [...container!.querySelectorAll("button")].find((b) =>
    b.textContent?.includes("Update Academic Info")
  ) as HTMLButtonElement;
  await act(async () => {
    saveButton.click();
  });

  expect(update).not.toHaveBeenCalled();
  expect(Swal.fire).toHaveBeenLastCalledWith(
    expect.objectContaining({ icon: "error", title: "Select a listed major" })
  );

  typeAcademicSearch("major", "cs");
  act(() => {
    (container!.querySelector('#major-options [role="option"]') as HTMLElement).click();
  });
  await act(async () => {
    saveButton.click();
  });

  expect(update).not.toHaveBeenCalled();
  expect(Swal.fire).toHaveBeenLastCalledWith(
    expect.objectContaining({ icon: "error", title: "Select a listed minor" })
  );

  typeAcademicSearch("minor", "econ");
  act(() => {
    (container!.querySelector('#minor-options [role="option"]') as HTMLElement).click();
  });
  await act(async () => {
    saveButton.click();
  });

  expect(update).toHaveBeenCalledWith(
    { path: "users/u-legacy" },
    { year: "Sophomore", majors: ["Computer Science"], major: null, minors: ["Economics"], minor: null }
  );
  expect(update).toHaveBeenCalledWith(
    { path: "public_users/u-legacy" },
    { year: "", majors: ["Computer Science"], major: null, minors: ["Economics"], minor: null }
  );
  expect(profileMajors(dbState["public_users"]["u-legacy"])).toBe("Computer Science");
  expect(profileMinors(dbState["public_users"]["u-legacy"])).toBe("Economics");
});

test("database rules grant admin write access to majors and minors under users and public_users", () => {
  const rules = JSON.parse(readFileSync(resolve("rules/database.rules.json"), "utf8"));
  const expectedRule = "$user_id === auth.uid || root.child('users').child(auth.uid).child('admin').val() === true";
  expect(rules.rules.users.$user_id.majors[".write"]).toBe(expectedRule);
  expect(rules.rules.users.$user_id.minor[".write"]).toBe(expectedRule);
  expect(rules.rules.users.$user_id.minors[".write"]).toBe(expectedRule);
  expect(rules.rules.public_users.$user_id.majors[".write"]).toBe(expectedRule);
  expect(rules.rules.public_users.$user_id.minor[".write"]).toBe(expectedRule);
  expect(rules.rules.public_users.$user_id.minors[".write"]).toBe(expectedRule);
});
