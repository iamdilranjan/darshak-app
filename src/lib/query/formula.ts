// A tiny, safe formula language for calculated columns, evaluated per row.
//   [Revenue] - [Cost]        ([Column Name] references, any characters inside brackets)
//   ([Revenue] - [Cost]) / [Revenue] * 100
// Supports numbers, + - * /, unary minus and parentheses. No eval, no functions.

export type Formula = { refs: string[]; evaluate: (get: (column: string) => number | null) => number | null };

type Node =
  | { t: "num"; v: number }
  | { t: "ref"; name: string }
  | { t: "neg"; e: Node }
  | { t: "bin"; op: "+" | "-" | "*" | "/"; l: Node; r: Node };

type Token = { t: "num"; v: number } | { t: "ref"; name: string } | { t: "op"; v: string };

function tokenize(src: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  while (i < src.length) {
    const c = src[i];
    if (/\s/.test(c)) {
      i++;
    } else if (c === "[") {
      const end = src.indexOf("]", i + 1);
      if (end < 0) throw new Error("Missing ] after column name.");
      const name = src.slice(i + 1, end).trim();
      if (!name) throw new Error("Empty column name in [ ].");
      tokens.push({ t: "ref", name });
      i = end + 1;
    } else if (/[\d.]/.test(c)) {
      const m = /^\d*\.?\d+(e[-+]?\d+)?/i.exec(src.slice(i));
      if (!m) throw new Error(`Invalid number near "${src.slice(i, i + 5)}".`);
      tokens.push({ t: "num", v: Number(m[0]) });
      i += m[0].length;
    } else if ("+-*/()".includes(c)) {
      tokens.push({ t: "op", v: c });
      i++;
    } else {
      throw new Error(`Unexpected "${c}". Wrap column names in [brackets], e.g. [Revenue] - [Cost].`);
    }
  }
  return tokens;
}

function parse(tokens: Token[]): Node {
  let pos = 0;
  const peek = () => tokens[pos];
  const isOp = (v: string) => peek()?.t === "op" && (peek() as { v: string }).v === v;

  function expr(): Node {
    let node = term();
    while (isOp("+") || isOp("-")) {
      const op = (tokens[pos++] as { v: "+" | "-" }).v;
      node = { t: "bin", op, l: node, r: term() };
    }
    return node;
  }
  function term(): Node {
    let node = unary();
    while (isOp("*") || isOp("/")) {
      const op = (tokens[pos++] as { v: "*" | "/" }).v;
      node = { t: "bin", op, l: node, r: unary() };
    }
    return node;
  }
  function unary(): Node {
    if (isOp("-")) {
      pos++;
      return { t: "neg", e: unary() };
    }
    if (isOp("+")) {
      pos++;
      return unary();
    }
    return primary();
  }
  function primary(): Node {
    const tok = tokens[pos++];
    if (!tok) throw new Error("Formula ends too early.");
    if (tok.t === "num") return { t: "num", v: tok.v };
    if (tok.t === "ref") return { t: "ref", name: tok.name };
    if (tok.v === "(") {
      const inner = expr();
      if (!isOp(")")) throw new Error("Missing closing ).");
      pos++;
      return inner;
    }
    throw new Error(`Unexpected "${tok.v}".`);
  }

  const tree = expr();
  if (pos < tokens.length) throw new Error("Unexpected text at the end of the formula.");
  return tree;
}

function collectRefs(node: Node, out: Set<string>) {
  if (node.t === "ref") out.add(node.name);
  else if (node.t === "neg") collectRefs(node.e, out);
  else if (node.t === "bin") {
    collectRefs(node.l, out);
    collectRefs(node.r, out);
  }
}

function evaluate(node: Node, get: (column: string) => number | null): number | null {
  switch (node.t) {
    case "num":
      return node.v;
    case "ref":
      return get(node.name);
    case "neg": {
      const v = evaluate(node.e, get);
      return v === null ? null : -v;
    }
    case "bin": {
      const l = evaluate(node.l, get);
      const r = evaluate(node.r, get);
      if (l === null || r === null) return null;
      if (node.op === "/") return r === 0 ? null : l / r;
      return node.op === "+" ? l + r : node.op === "-" ? l - r : l * r;
    }
  }
}

// Throws a user-facing Error when the formula is invalid or uses unknown columns.
export function compileFormula(src: string, knownColumns?: string[]): Formula {
  if (!src.trim()) throw new Error("Formula is empty.");
  const tree = parse(tokenize(src));
  const refs = new Set<string>();
  collectRefs(tree, refs);
  if (knownColumns) {
    const missing = [...refs].filter((r) => !knownColumns.includes(r));
    if (missing.length) throw new Error(`Unknown column${missing.length > 1 ? "s" : ""}: ${missing.join(", ")}.`);
  }
  return { refs: [...refs], evaluate: (get) => evaluate(tree, get) };
}
