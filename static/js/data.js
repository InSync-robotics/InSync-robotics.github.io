/* InSync project page: every number drawn in a chart or printed in a table.
 *
 * All values are percentages. "inc" is the planning-inconsistency rate (lower is better),
 * "sr" is the task success rate (higher is better). Edit the numbers here and both the
 * charts and their table views follow.
 *
 * Write the policy name as "π0.5": main.js sets the "0.5" as a subscript wherever it is shown.
 */
window.INSYNC = {
  /* One colour code for the whole page: three neutral steps and one accent. */
  series: {
    base:   { label: "Base",   color: "#BFB5A7" },
    grpo:   { label: "GRPO",   color: "#8B8073" },
    gigpo:  { label: "GiGPO",  color: "#544C43" },
    insync: { label: "InSync", color: "#E66B2D" }
  },

  /* TL;DR cards: base -> InSync, in task success. */
  headline: [
    { title: "EB-ALFRED", sub: "Symbolic skills", href: "#eb-alfred",
      from: 63.3, to: 83.7, delta: "+20.4 pp", fromLabel: "Base", toLabel: "InSync" },
    { title: "RoboLab-120", sub: "π0.5 low-level policy", href: "#robolab",
      from: 13.9, to: 30.3, delta: "+16.4 pp", fromLabel: "Base", toLabel: "InSync" },
    { title: "Zero-shot cross-policy", sub: "π0.5 → Cosmos3-Nano-Policy", href: "#cross-policy",
      from: 20.6, to: 35.8, delta: "+15.2 pp", fromLabel: "Policy alone", toLabel: "+ InSync" }
  ],

  /* Training efficiency on EB-ALFRED (Qwen3.5-4B), InSync against GRPO. */
  efficiency: [
    { value: "3.3×", what: "fewer RL steps", target: "to match GRPO’s best success rate" },
    { value: "3.9×", what: "fewer training FLOPs", target: "to match GRPO’s best success rate" },
    { value: "3.8×", what: "fewer RL steps", target: "to match GRPO’s lowest inconsistency" },
    { value: "4.5×", what: "fewer training FLOPs", target: "to match GRPO’s lowest inconsistency" }
  ],

  charts: {
    ebAlfred: {
      baseNote: "Base = the SFT planner",
      layout: "rows",
      panels: [
        { title: "Task success", unit: "%", better: "up", max: 100, ticks: [0, 25, 50, 75, 100],
          groups: [
            { label: "Qwen3.5-4B",     bars: { base: 63.3, grpo: 72.7, gigpo: 79.7, insync: 83.7 } },
            { label: "Gemma-4-E4B-it", bars: { base: 55.7, grpo: 74.3, gigpo: 69.7, insync: 80.7 } }
          ],
          refs: [ { label: "GPT-6-Astra", value: 89.0 }, { label: "GPT-5.6", value: 78.3 } ] },
        { title: "Planning inconsistency", unit: "%", better: "down", max: 20, ticks: [0, 5, 10, 15, 20],
          groups: [
            { label: "Qwen3.5-4B",     bars: { base: 12.57, grpo: 7.65, gigpo: 4.92, insync: 2.18 } },
            { label: "Gemma-4-E4B-it", bars: { base: 16.86, grpo: 14.24, gigpo: 12.19, insync: 2.83 } }
          ] }
      ],
      table: {
        caption: "EB-ALFRED, 300 validation episodes",
        cols: ["Model", "Success (%)", "Inconsistency (%)"],
        rows: [
          { head: "Proprietary models (reference)" },
          { cells: ["GPT-6-Astra", "89.0", "0.16"], muted: true },
          { cells: ["GPT-5.6", "78.3", "0.54"], muted: true },
          { head: "Prior work (as reported in their papers)" },
          { cells: ["RoboGPT-R1-3B (Qwen2.5-VL)", "55.3", "–"] },
          { cells: ["WAP-7B", "62.7", "–"] },
          { cells: ["RoboAgent-3B", "67.0", "–"] },
          { head: "Qwen3.5-4B" },
          { cells: ["Base (SFT)", "63.3", "12.57"] },
          { cells: ["GRPO", "72.7", "7.65"] },
          { cells: ["GiGPO", "79.7", "4.92"] },
          { cells: ["InSync", "83.7", "2.18"], insync: true },
          { head: "Gemma-4-E4B-it" },
          { cells: ["Base (SFT)", "55.7", "16.86"] },
          { cells: ["GRPO", "74.3", "14.24"] },
          { cells: ["GiGPO", "69.7", "12.19"] },
          { cells: ["InSync", "80.7", "2.83"], insync: true }
        ]
      }
    },

    robolab: {
      baseNote: "Base = zero-shot Qwen3.5-4B",
      panels: [
        { title: "Task success", unit: "%", better: "up", max: 40, ticks: [0, 10, 20, 30, 40],
          groups: [ { label: "Qwen3.5-4B planner over frozen π0.5",
                      bars: { base: 13.9, grpo: 25.6, gigpo: 26.9, insync: 30.3 } } ],
          refs: [ { label: "VoLo", value: 29.5 }, { label: "π0.5 alone", value: 17.8 } ] },
        { title: "Planning inconsistency", unit: "%", better: "down", max: 15, ticks: [0, 5, 10, 15],
          groups: [ { label: "Qwen3.5-4B planner over frozen π0.5",
                      bars: { base: 7.9, grpo: 10.8, insync: 2.9 } } ] }
      ],
      table: {
        caption: "RoboLab-120, vague instructions, 120 tasks × 3 trials",
        cols: ["Method", "Success (%)", "Inconsistency (%)"],
        rows: [
          { head: "VLA-based" },
          { cells: ["π0.5 alone", "17.8", "–"] },
          { cells: ["VoLo", "29.5", "–"] },
          { head: "Qwen3.5-4B planner over frozen π0.5" },
          { cells: ["Zero-shot (Base)", "13.9", "7.9"] },
          { cells: ["GRPO", "25.6", "10.8"] },
          { cells: ["GiGPO", "26.9", "–"] },
          { cells: ["InSync", "30.3", "2.9"], insync: true }
        ]
      }
    },

    robolabCosmos3: {
      baseNote: "Base = Qwen3.5-4B without RL training",
      panels: [
        { title: "Task success", unit: "%", better: "up", max: 50, ticks: [0, 10, 20, 30, 40, 50],
          groups: [ { label: "Qwen3.5-4B planner over frozen Cosmos3-Nano-Policy",
                      bars: { base: 18.6, grpo: 34.2, insync: 40.8 } } ],
          refs: [ { label: "native reasoner", value: 28.6 }, { label: "Cosmos3 alone", value: 20.6 } ] },
        { title: "Planning inconsistency", unit: "%", better: "down", max: 20, ticks: [0, 5, 10, 15, 20],
          groups: [ { label: "Qwen3.5-4B planner over frozen Cosmos3-Nano-Policy",
                      bars: { base: 14.7, grpo: 6.2, insync: 3.4 } } ] }
      ],
      table: {
        caption: "RoboLab-120, vague instructions, 120 tasks × 3 trials, Cosmos3-Nano-Policy as System 1",
        cols: ["Method", "Success (%)", "Inconsistency (%)"],
        rows: [
          { head: "World-action models" },
          { cells: ["DreamZero", "14.9", "–"] },
          { cells: ["Cosmos3-Nano-Policy", "20.6", "–"] },
          { cells: ["+ native Cosmos3 reasoner", "28.6", "–"] },
          { cells: ["Atomic-WAM", "31.6", "–"] },
          { head: "Qwen3.5-4B planner trained with Cosmos3-Nano-Policy as System 1" },
          { cells: ["Without RL training (Base)", "18.6", "14.7"] },
          { cells: ["GRPO", "34.2", "6.2"] },
          { cells: ["InSync", "40.8", "3.4"], insync: true }
        ]
      }
    },

    ebHabitat: {
      baseNote: "Base = the SFT planner",
      panels: [
        { title: "Task success", unit: "%", better: "up", max: 60, ticks: [0, 20, 40, 60],
          groups: [
            { label: "Qwen3.5-4B",     bars: { base: 32.3, grpo: 43.3, gigpo: 41.7, insync: 56.3 } },
            { label: "Gemma-4-E4B-it", bars: { base: 38.3, grpo: 39.3, gigpo: 39.7, insync: 53.7 } }
          ] }
      ],
      table: {
        caption: "EB-Habitat, zero-shot from the EB-ALFRED planners, 300 episodes",
        cols: ["Planner", "Success (%)"],
        rows: [
          { head: "Qwen3.5-4B" },
          { cells: ["Base (SFT)", "32.3"] },
          { cells: ["GRPO", "43.3"] },
          { cells: ["GiGPO", "41.7"] },
          { cells: ["InSync", "56.3"], insync: true },
          { head: "Gemma-4-E4B-it" },
          { cells: ["Base (SFT)", "38.3"] },
          { cells: ["GRPO", "39.3"] },
          { cells: ["GiGPO", "39.7"] },
          { cells: ["InSync", "53.7"], insync: true }
        ]
      }
    },

    liberoPro: {
      baseNote: "Base = zero-shot Qwen3.5-4B",
      panels: [
        { title: "Task success", unit: "%", better: "up", max: 40, ticks: [0, 10, 20, 30, 40],
          groups: [ { label: "Qwen3.5-4B planner over frozen π0.5 (fine-tuned on LIBERO)",
                      bars: { base: 25.1, grpo: 25.5, gigpo: 26.8, insync: 27.9 } } ],
          refs: [ { label: "π0.5 alone", value: 25.4 } ] },
        { title: "Planning inconsistency", unit: "%", better: "down", max: 20, ticks: [0, 5, 10, 15, 20],
          groups: [ { label: "Qwen3.5-4B planner over frozen π0.5 (fine-tuned on LIBERO)",
                      bars: { base: 18.6, grpo: 8.2, gigpo: 8.6, insync: 5.9 } } ] }
      ],
      table: {
        caption: "LIBERO-PRO, zero-shot from the RoboLab planners (overall)",
        cols: ["Method", "Success (%)", "Inconsistency (%)"],
        rows: [
          { cells: ["π0.5 (fine-tuned on LIBERO) alone", "25.4", "–"] },
          { head: "Qwen3.5-4B planner over that frozen π0.5" },
          { cells: ["Zero-shot (Base)", "25.1", "18.6"] },
          { cells: ["GRPO", "25.5", "8.2"] },
          { cells: ["GiGPO", "26.8", "8.6"] },
          { cells: ["InSync", "27.9", "5.9"], insync: true }
        ]
      }
    },

    crossPolicy: {
      baseNote: "Base = Qwen3.5-4B without RL training",
      panels: [
        { title: "Task success", unit: "%", better: "up", max: 40, ticks: [0, 10, 20, 30, 40],
          groups: [ { label: "Qwen3.5-4B planner run with Cosmos3-Nano-Policy",
                      bars: { base: 18.6, grpo: 30.8, gigpo: 30.6, insync: 35.8 } } ],
          refs: [ { label: "native reasoner", value: 28.6 }, { label: "Cosmos3 alone", value: 20.6 } ] },
        { title: "Planning inconsistency", unit: "%", better: "down", max: 20, ticks: [0, 5, 10, 15, 20],
          groups: [ { label: "Qwen3.5-4B planner run with Cosmos3-Nano-Policy",
                      bars: { base: 14.7, grpo: 12.2, gigpo: 7.2, insync: 4.3 } } ] }
      ],
      table: {
        caption: "RoboLab-120, vague instructions, world-action models as System 1",
        cols: ["Method", "Success (%)", "Inconsistency (%)"],
        rows: [
          { head: "World-action models" },
          { cells: ["DreamZero", "14.9", "–"] },
          { cells: ["Cosmos3-Nano-Policy", "20.6", "–"] },
          { cells: ["+ native Cosmos3 reasoner", "28.6", "–"] },
          { cells: ["Atomic-WAM", "31.6", "–"] },
          { head: "Qwen3.5-4B planner run with Cosmos3-Nano-Policy (RL planners trained with π0.5 only)" },
          { cells: ["Without RL training (Base)", "18.6", "14.7"] },
          { cells: ["GRPO", "30.8", "12.2"] },
          { cells: ["GiGPO", "30.6", "7.2"] },
          { cells: ["InSync", "35.8", "4.3"], insync: true }
        ]
      }
    }
  },

  /* Hero illustration: a schematic, not a recorded rollout.
   * w = what the gripper really holds at the start of the turn, p = what the command assumes.
   * 0 = empty, 1 = holding. */
  hero: {
    lanes: [
      { id: "out", name: "Out of sync", sub: "the planner loses track of what System 1 did",
        turns: [
          { w: 0, p: 0, cmd: "pick up the orange",           note: "gripper is empty" },
          { w: 0, p: 1, cmd: "place the orange in the bowl", note: "the grasp failed: gripper is empty" },
          { w: 0, p: 0, cmd: "pick up the orange",           note: "gripper is empty" },
          { w: 1, p: 0, cmd: "pick up the lettuce",          note: "gripper still holds the orange" },
          { w: 1, p: 1, cmd: "place the orange in the bowl", note: "gripper holds the orange" },
          { w: 0, p: 0, cmd: "pick up the lettuce",          note: "gripper is empty" }
        ] },
      { id: "in", name: "InSync", sub: "trained with turn-level feedback from the world state",
        turns: [
          { w: 0, p: 0, cmd: "pick up the orange",            note: "gripper is empty" },
          { w: 0, p: 0, cmd: "pick up the orange again",      note: "the grasp failed: gripper is empty" },
          { w: 1, p: 1, cmd: "place the orange in the bowl",  note: "gripper holds the orange" },
          { w: 0, p: 0, cmd: "pick up the lettuce",           note: "gripper is empty" },
          { w: 1, p: 1, cmd: "place the lettuce in the bowl", note: "gripper holds the lettuce" },
          { w: 0, p: 0, cmd: "pick up the apple",             note: "gripper is empty" }
        ] }
    ]
  }
};
