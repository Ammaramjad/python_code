import { beforeEach, describe, expect, it } from "vitest";
import { useEditor } from "./useEditor";

const mem = new Map<string, string>();
const storage = {
  getItem: (k: string) => mem.get(k) ?? null,
  setItem: (k: string, v: string) => void mem.set(k, v),
  removeItem: (k: string) => void mem.delete(k),
  clear: () => mem.clear(),
  key: () => null,
  length: 0,
};
Object.defineProperty(globalThis, "localStorage", { value: storage, configurable: true });

describe("editor commands", () => {
  beforeEach(() => {
    mem.clear();
    useEditor.getState().loadProject({ version: 1, name: "T", objects: [], walls: [], bookmarks: [] });
    useEditor.setState({ history: [], future: [], selection: [] });
  });

  it("creates, selects, and undoes an object", () => {
    useEditor.getState().addKind("pallet-rack", [1, 0, 2]);
    expect(useEditor.getState().objects).toHaveLength(1);
    expect(useEditor.getState().selection[0]?.type).toBe("object");
    useEditor.getState().undo();
    expect(useEditor.getState().objects).toHaveLength(0);
  });

  it("round-trips a project through local save", () => {
    useEditor.getState().addKind("amr", [0, 0, 0]);
    useEditor.setState({ projectName: "Roundtrip" });
    useEditor.getState().saveLocal();
    useEditor.getState().newProject();
    expect(useEditor.getState().objects).toHaveLength(0);
    useEditor.getState().restoreLatest();
    expect(useEditor.getState().projectName).toBe("Roundtrip");
    expect(useEditor.getState().objects[0]?.kind).toBe("amr");
    expect(useEditor.getState().objects[0]?.robot?.model).toBeTruthy();
  });

  it("keeps the simulation running when robots have no path yet", () => {
    useEditor.getState().addKind("amr", [0, 0, 0]);
    useEditor.getState().setSim("running");
    useEditor.getState().stepSim(0.1);
    expect(useEditor.getState().simStatus).toBe("running");
    expect(useEditor.getState().simTime).toBeGreaterThan(0);
  });

  it("draws a wall from two ground points", () => {
    useEditor.getState().setTool("wall");
    useEditor.getState().pointerGround([0, 0]);
    useEditor.getState().pointerGround([4, 0]);
    expect(useEditor.getState().walls).toHaveLength(1);
    const wall = useEditor.getState().walls[0];
    useEditor.getState().setTool("opening");
    useEditor.getState().placeOpening(wall.id, 2);
    expect(useEditor.getState().walls[0].openings).toHaveLength(1);
  });
});
