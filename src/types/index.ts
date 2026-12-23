export type Prettify<T> = {
  [K in keyof T]: T[K]
} & {}

export type AllowedKeys<T> = keyof T

type ExactUnionArray<Union, Arr extends readonly Union[]> =
  Exclude<Union, Arr[number]> extends never
    ? Exclude<Arr[number], Union> extends never
      ? Arr
      : never
    : never

export function defineAllValues<Union>(): <Arr extends readonly Union[]>(
  values: ExactUnionArray<Union, Arr>,
) => ExactUnionArray<Union, Arr> {
  return <Arr extends readonly Union[]>(values: ExactUnionArray<Union, Arr>) =>
    values
}
