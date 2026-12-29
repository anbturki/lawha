const PICTURE_PARAM = "picture";

type ReadableParams = { get(name: string): string | null; toString(): string };

export function readPicture(params: ReadableParams): string | null {
  return params.get(PICTURE_PARAM);
}

export function withPicture(pathname: string, params: ReadableParams, picture: string | null): string {
  const next = new URLSearchParams(params.toString());
  if (picture === null) next.delete(PICTURE_PARAM);
  else next.set(PICTURE_PARAM, picture);
  const query = next.toString();
  return query === "" ? pathname : `${pathname}?${query}`;
}
