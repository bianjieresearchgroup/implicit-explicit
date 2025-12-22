"use client";
import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";

import R3fForceGraph from "r3f-forcegraph";
import { TrackballControls } from "@react-three/drei";

import { useTextContext } from "@/src/context/text.context";
import SpriteText from "three-spritetext";

import nlp from "compromise";

type NodeId = string;

type GraphNode = {
  id: NodeId;
  label: string;
  kind: "person" | "verb" | "noun" | "adj" | "word";
  color?: string;
};

type GraphLink = {
  source: NodeId | GraphNode;
  target: NodeId | GraphNode;
  value?: number;
};

type GraphData = {
  nodes: GraphNode[];
  links: GraphLink[];
};

type ForceGraphRef = {
  tickFrame: () => void;
};

const toId = (prefix: string, value: string) =>
  `${prefix}:${value.toLowerCase().replace(/[^a-z0-9_-]+/gi, "-")}`;

const Experience = () => {
  const fgRef = useRef<ForceGraphRef | null>(null);

  const { text } = useTextContext();

  /*.
  EVERYTHING IN THE USEMEMO IS RELATED TO CREATING THE DATA 
  */

  const gData = useMemo<GraphData>(() => {
    const raw = text.trim();

    if (!raw) return { nodes: [], links: [] };

    const doc = nlp(raw);

    // Collect entities
    const people = doc.people().out("array") as string[];
    const verbs = doc.verbs().out("array") as string[];
    const nouns = doc.nouns().out("array") as string[];
    const adjs = doc.adjectives().out("array") as string[];

    const nodeMap = new Map<string, GraphNode>();
    const linkSet = new Set<string>();
    const links: GraphLink[] = [];

    const addLink = (source: string, target: string, value = 1) => {
      const key = `${source}->${target}`;
      if (linkSet.has(key)) return;
      linkSet.add(key);
      links.push({ source, target, value });
    };

    // Tokenize into words; each *unique* cleaned word becomes exactly one node.
    const tokens = raw.split(/\s+/g).filter(Boolean).slice(0, 400);

    // Build quick lookup sets for tagging
    const peopleSet = new Set(people.map((p) => p.toLowerCase()));
    const verbSet = new Set(verbs.map((v) => v.toLowerCase()));
    const nounSet = new Set(nouns.map((n) => n.toLowerCase()));
    const adjSet = new Set(adjs.map((a) => a.toLowerCase()));

    // One node per unique cleaned word
    const wordIdByWord = new Map<string, string>();
    const kindByWord = new Map<string, GraphNode["kind"]>();
    const labelByWord = new Map<string, string>();

    const normalizeToken = (w: string) =>
      w
        .toLowerCase()
        .replace(/^[^a-z0-9]+|[^a-z0-9]+$/gi, "")
        .trim();

    const classify = (w: string): GraphNode["kind"] => {
      const key = normalizeToken(w);
      if (!key) return "word";
      // Prefer person over noun/adj if it matches both
      if (peopleSet.has(key)) return "person";
      if (verbSet.has(key)) return "verb";
      if (adjSet.has(key)) return "adj";
      if (nounSet.has(key)) return "noun";
      return "word";
    };

    const getOrCreateWordNode = (token: string) => {
      const cleaned = normalizeToken(token);
      if (!cleaned) return undefined;

      const kind = classify(token);

      // Ensure stable kind: person wins over others if we later see it recognized as person
      const prevKind = kindByWord.get(cleaned);
      const nextKind: GraphNode["kind"] =
        prevKind === "person"
          ? "person"
          : kind === "person"
          ? "person"
          : prevKind ?? kind;

      kindByWord.set(cleaned, nextKind);
      if (!labelByWord.has(cleaned)) labelByWord.set(cleaned, token);

      if (!wordIdByWord.has(cleaned)) {
        wordIdByWord.set(cleaned, toId("w", cleaned));
      }

      const id = wordIdByWord.get(cleaned)!;
      if (!nodeMap.has(id)) {
        nodeMap.set(id, {
          id,
          label: labelByWord.get(cleaned)!,
          kind: nextKind,
          color: "#ffffff",
        });
      } else {
        // keep kind up to date
        const existing = nodeMap.get(id)!;
        existing.kind = nextKind;
      }

      return id;
    };

    // Create nodes for all unique words and also capture the sequence for light adjacency links
    const wordSequence: string[] = [];
    for (const t of tokens) {
      const id = getOrCreateWordNode(t);
      if (id) wordSequence.push(id);
    }

    // Light adjacency links to preserve some local context (low weight)
    for (let i = 1; i < wordSequence.length; i++) {
      const a = wordSequence[i - 1];
      const b = wordSequence[i];
      if (a !== b) addLink(a, b, 0.1);
    }

    // Clause-based: Subject (is/are/was/were/am) (not)? Descriptor(s)
    // Examples:
    // - "Tom is cool" => Tom -> cool
    // - "Birds are cool and small" => Birds -> cool, Birds -> small, cool <-> small
    // - "Tom is not small" => Tom -> small (weak)

    const sentences = doc.sentences().out("array") as string[];
    for (const s of sentences) {
      const sd = nlp(s);

      const clauses = sd
        .match("(#Person|#Noun) (is|are|was|were|am) (not)? *")
        .out("array") as string[];

      for (const clause of clauses) {
        const cd = nlp(clause);

        // Extract subject
        const subj = (cd.match("#Person|#Noun").out("array") as string[])[0];
        const subjId = subj ? getOrCreateWordNode(subj) : undefined;
        if (!subjId) continue;

        // Negation?
        const isNegated = cd.match("not").found;

        // Get descriptor tail (everything after the copula), split on conjunctions
        const tail = clause
          .replace(/^(?:\s*\S+\s+)*(is|are|was|were|am)\s+/i, "")
          .trim();

        const parts = tail
          .split(/\band\b|,|\.|;|\bbut\b/gi)
          .map((p) => p.trim())
          .filter(Boolean)
          .slice(0, 8);

        const descriptorIds: string[] = [];

        for (const part of parts) {
          const pd = nlp(part);
          const partAdjs = pd.adjectives().out("array") as string[];
          const partNouns = pd.nouns().out("array") as string[];

          const descriptors = [...partAdjs, ...partNouns]
            .map((d) => ({ raw: d, key: normalizeToken(d) }))
            .filter((d) => d.key);

          for (const d of descriptors) {
            const did = getOrCreateWordNode(d.raw);
            if (!did) continue;

            // Strong attraction when affirmed, weak when negated
            addLink(subjId, did, isNegated ? 0.25 : 2.5);
            descriptorIds.push(did);
          }
        }

        // Lightly connect descriptors that belong to the same subject/clause
        for (let i = 0; i < descriptorIds.length; i++) {
          for (let j = i + 1; j < descriptorIds.length; j++) {
            addLink(descriptorIds[i], descriptorIds[j], 0.5);
          }
        }
      }

      // Generic verb-object links (helps for inputs like "I like birds")
      const vo = sd.match("#Verb (a|an|the)? #Noun").out("array") as string[];
      for (const phrase of vo) {
        const pd = nlp(phrase);
        const v = (pd.verbs().out("array") as string[])[0];
        const n = (pd.nouns().out("array") as string[])[0];
        const vid = v ? getOrCreateWordNode(v) : undefined;
        const nid = n ? getOrCreateWordNode(n) : undefined;
        if (!vid || !nid) continue;
        addLink(vid, nid, 1.2);
      }
    }

    const nodes = Array.from(nodeMap.values());
    return { nodes, links };
  }, [text]);

  useFrame(() => {
    fgRef.current?.tickFrame();
  });

  return (
    <>
      <TrackballControls />
      <ambientLight color={0xcccccc} intensity={Math.PI} />
      <directionalLight intensity={0.6 * Math.PI} />
      <R3fForceGraph
        // r3f-forcegraph ref typing is loose; we only need tickFrame()
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        ref={fgRef as any}
        graphData={gData}
        nodeColor={() => "#ffffff"}
        nodeThreeObject={(node: GraphNode) => {
          const sprite = new SpriteText(node.label);
          sprite.color = "#ffffff";
          sprite.textHeight = 8;

          // Subtle background tint by kind (still mostly neutral)
          if (node.kind === "person") sprite.backgroundColor = "#ff0000";
          else if (node.kind === "verb") sprite.backgroundColor = "#0000ff";
          else if (node.kind === "noun") sprite.backgroundColor = "#00ff00";
          else if (node.kind === "adj") sprite.backgroundColor = "#ffff00";
          else sprite.backgroundColor = "#ff00ff";

          // Make labels readable and avoid writing depth so they don't disappear behind links/nodes
          if (sprite.material) {
            sprite.material.depthWrite = false;
            sprite.material.depthTest = true;
          }
          return sprite;
        }}
      />
    </>
  );
};

export default Experience;
