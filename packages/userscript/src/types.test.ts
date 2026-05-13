import { describe, it, expect } from "vitest";
import { PanelState } from "./types.js";

describe("types", () => {
  it("should define PanelState with 9 values", () => {
    const values = Object.values(PanelState);
    expect(values).toHaveLength(9);
    expect(values).toContain(PanelState.FIRST_INSTALL);
    expect(values).toContain(PanelState.IDLE);
    expect(values).toContain(PanelState.CONFIGURING);
    expect(values).toContain(PanelState.ARMED);
    expect(values).toContain(PanelState.PRE_FLIGHT);
    expect(values).toContain(PanelState.SNIPING);
    expect(values).toContain(PanelState.SUCCESS);
    expect(values).toContain(PanelState.FAILED);
    expect(values).toContain(PanelState.STOPPED);
  });
});
