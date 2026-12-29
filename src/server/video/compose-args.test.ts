import { describe, expect, test } from "bun:test";
import { buildComposeArgs, buildComposeGraph, type ComposeInput } from "./compose-args";

const BASE: ComposeInput = {
  statePngs: ["/t/state-000.png", "/t/state-001.png", "/t/state-002.png"],
  stateStartFrames: [0, 60, 150],
  totalFrames: 300,
  audioWavs: ["/t/ayah-01.wav", "/t/ayah-02.wav"],
  gapSeconds: 0.4,
  fadeOutSeconds: 1.5,
  lineFadeSeconds: 0.5,
  graphFile: "/t/graph.txt",
  outFile: "/t/out.mp4",
};

describe("buildComposeGraph", () => {
  const graph = buildComposeGraph(BASE);

  test("normalises every state input to the same timebase, rate and pixel format", () => {
    for (const index of [0, 1, 2]) {
      expect(graph).toContain(`[${index}:v]settb=1/30,fps=30,scale=out_color_matrix=bt709:out_range=tv,format=yuv420p[v${index}]`);
    }
  });

  test("chains crossfades that start at each state start and last one line fade", () => {
    expect(graph).toContain("[v0][v1]xfade=transition=fade:duration=0.500:offset=2.000[x1]");
    expect(graph).toContain("[x1][v2]xfade=transition=fade:duration=0.500:offset=5.000[x2]");
    expect(graph).toContain("[x2]null[vout]");
  });

  test("shortens a fade when two states are closer than the fade length", () => {
    const close = buildComposeGraph({ ...BASE, stateStartFrames: [0, 6, 150] });
    expect(close).toContain("xfade=transition=fade:duration=0.200:offset=0.200[x1]");
  });

  test("pads every ayah but the last by the gap, joins them, fades out the end and pads to the full length", () => {
    expect(graph).toContain("[3:a]apad=pad_dur=0.400[p0]");
    expect(graph).toContain("[4:a]anull[p1]");
    expect(graph).toContain("[p0][p1]concat=n=2:v=0:a=1,afade=t=out:st=8.500:d=1.500,apad=whole_dur=10.000[aout]");
  });

  test("a single state has no crossfade", () => {
    const single = buildComposeGraph({ ...BASE, statePngs: ["/t/state-000.png"], stateStartFrames: [0] });
    expect(single).not.toContain("xfade");
    expect(single).toContain("[v0]null[vout]");
  });
});

describe("buildComposeArgs", () => {
  const args = buildComposeArgs(BASE);

  test("loops each state for exactly the time it must cover", () => {
    const lengths: string[] = [];
    args.forEach((arg, index) => {
      if (arg === "-t" && args[index + 4] === "-i") lengths.push(args[index + 1] ?? "");
    });
    expect(lengths).toEqual(["2.500", "3.500", "5.000"]);
  });

  test("allows only local files on every input and never reads stdin", () => {
    expect(args.slice(0, 5)).toEqual(["-nostdin", "-hide_banner", "-v", "error", "-y"]);
    const inputs = args.filter((arg) => arg === "-i").length;
    const whitelists = args.filter((arg) => arg === "-protocol_whitelist").length;
    expect(inputs).toBe(5);
    expect(whitelists).toBe(5);
    expect(args[args.indexOf("-protocol_whitelist") + 1]).toBe("file");
  });

  test("reads the graph from a file and maps the two outputs", () => {
    expect(args).toContain("-/filter_complex");
    expect(args[args.indexOf("-/filter_complex") + 1]).toBe("/t/graph.txt");
    expect(args.join(" ")).toContain("-map [vout] -map [aout]");
  });

  test("encodes YouTube friendly H.264, AAC and faststart and ends at the output file", () => {
    const joined = args.join(" ");
    expect(joined).toContain("-c:v libx264");
    expect(joined).toContain("-profile:v high");
    expect(joined).toContain("-pix_fmt yuv420p");
    expect(joined).toContain("-c:a aac");
    expect(joined).toContain("-ar 48000");
    expect(joined).toContain("-movflags +faststart");
    expect(joined).toContain("-t 10.000");
    expect(args[args.length - 1]).toBe("/t/out.mp4");
  });

  test("keeps every path as its own argument, never joined into a shell string", () => {
    expect(args).toContain("/t/state-000.png");
    expect(args).toContain("/t/ayah-02.wav");
  });
});
