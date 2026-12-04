import { chips, parseFilters, toParams } from "./filters";

const opts = { years: [2018, 2019, 2020, 2021, 2022, 2023], categories: ["5+", "ADU", "SFD"] };
const parse = (qs: string) => parseFilters(new URLSearchParams(qs), opts);

describe("parseFilters", () => {
  it("returns empty filters for an empty address", () => {
    expect(parse("")).toEqual({ q: "", from: null, to: null, types: [], status: null, minHomes: null });
  });

  it("ignores values that are not known options", () => {
    const f = parse("from=1999&to=abc&types=5%2B,BOGUS,5%2B&status=nope&min=-4");
    expect(f.from).toBeNull();
    expect(f.to).toBeNull();
    expect(f.types).toEqual(["5+"]);
    expect(f.status).toBeNull();
    expect(f.minHomes).toBeNull();
  });

  it("swaps a reversed year range", () => {
    const f = parse("from=2023&to=2019");
    expect([f.from, f.to]).toEqual([2019, 2023]);
  });

  it("trims and caps the search text", () => {
    expect(parse(`q=${"x".repeat(200)}`).q).toHaveLength(60);
    expect(parse("q=%20%20Cupertino%20").q).toBe("Cupertino");
  });

  it("rejects non-integer and oversized minimum homes", () => {
    expect(parse("min=2.5").minHomes).toBeNull();
    expect(parse("min=1000000").minHomes).toBeNull();
    expect(parse("min=12").minHomes).toBe(12);
  });
});

describe("toParams and chips", () => {
  it("round-trips a full filter set", () => {
    const f = parse("q=Cupertino&from=2019&to=2022&types=5%2B,ADU&status=no_link&min=5");
    expect(parse(toParams(f).toString())).toEqual(f);
  });

  it("produces one removable chip per active filter", () => {
    const f = parse("q=Cupertino&from=2019&types=5%2B,ADU&status=open");
    const list = chips(f);
    expect(list.map((c) => c.key)).toEqual(["q", "years", "type-5+", "type-ADU", "status"]);
    const withoutStatus = list.find((c) => c.key === "status")!.remove(f);
    expect(withoutStatus.status).toBeNull();
    expect(f.status).toBe("open");
  });
});
