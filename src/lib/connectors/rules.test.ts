import { describe, expect, it } from "vitest";

import { checkSelectQuery, isPrivateAddress, sheetExportUrl, toCsv } from "@/lib/connectors/rules";

describe("sheetExportUrl", () => {
  const id = "1AbCdEfGhIjKlMnOpQrStUvWxYz0123456789";
  it("turns share/edit links into CSV export links, keeping the tab", () => {
    expect(sheetExportUrl(`https://docs.google.com/spreadsheets/d/${id}/edit?usp=sharing`)).toBe(
      `https://docs.google.com/spreadsheets/d/${id}/export?format=csv`,
    );
    expect(sheetExportUrl(`https://docs.google.com/spreadsheets/d/${id}/edit?gid=42#gid=42`)).toBe(
      `https://docs.google.com/spreadsheets/d/${id}/export?format=csv&gid=42`,
    );
    expect(sheetExportUrl(`https://docs.google.com/spreadsheets/d/${id}/edit#gid=123456`)).toBe(
      `https://docs.google.com/spreadsheets/d/${id}/export?format=csv&gid=123456`,
    );
  });

  it("rejects anything that isn't a Google Sheets link", () => {
    expect(sheetExportUrl("https://evil.com/spreadsheets/d/" + id)).toBeNull();
    expect(sheetExportUrl(`http://docs.google.com/spreadsheets/d/${id}`)).toBeNull();
    expect(sheetExportUrl("https://docs.google.com/document/d/" + id)).toBeNull();
    expect(sheetExportUrl("not a url")).toBeNull();
  });
});

describe("isPrivateAddress", () => {
  it("blocks internal ranges and allows public ones", () => {
    for (const ip of ["127.0.0.1", "10.1.2.3", "172.20.0.5", "192.168.1.1", "169.254.169.254", "100.64.0.1", "0.0.0.0", "::1", "fd00::1", "fe80::1", "::ffff:10.0.0.1"]) {
      expect(isPrivateAddress(ip), ip).toBe(true);
    }
    for (const ip of ["8.8.8.8", "3.248.10.20", "172.32.0.1", "2a05:d018:a0::1"]) {
      expect(isPrivateAddress(ip), ip).toBe(false);
    }
  });
});

describe("checkSelectQuery", () => {
  it("accepts a single SELECT or WITH query", () => {
    expect(checkSelectQuery("SELECT * FROM orders;")).toEqual({ ok: true, sql: "SELECT * FROM orders" });
    expect(checkSelectQuery("-- note\nwith t as (select 1) select * from t")).toMatchObject({ ok: true });
  });

  it("rejects writes, multiple statements and tricks", () => {
    expect(checkSelectQuery("DELETE FROM orders")).toMatchObject({ ok: false });
    expect(checkSelectQuery("select 1; drop table orders")).toMatchObject({ ok: false, reason: expect.stringContaining("one query") });
    expect(checkSelectQuery("select pg_sleep(100)")).toMatchObject({ ok: false });
    expect(checkSelectQuery("with x as (delete from t returning *) select * from x")).toMatchObject({ ok: false });
    expect(checkSelectQuery("select * into outfile '/tmp/x' from t")).toMatchObject({ ok: false });
    expect(checkSelectQuery("")).toMatchObject({ ok: false });
  });
});

describe("toCsv", () => {
  it("quotes values with commas, quotes and newlines", () => {
    expect(toCsv(["a", "b"], [["x,y", 'say "hi"'], [null, 3]])).toBe('a,b\n"x,y","say ""hi"""\n,3');
  });
});
