import type { IAutoMovieInspectionPass } from "@automovie/interface";
import type { ChangeEvent, JSX } from "react";

import { InspectorNumberField } from "../InspectorNumberField";

/** The control of one setting of a pass, by what kind of value it takes. */
export function InspectorPassSetting(
  props: IInspectorPassSettingProps,
): JSX.Element {
  const { parameter, value, change }: IInspectorPassSettingProps = props;
  switch (parameter.type) {
    case "number":
      return (
        <InspectorNumberField
          label={
            parameter.unit === ""
              ? parameter.label
              : `${parameter.label} (${parameter.unit})`
          }
          value={Number(value)}
          commit={change}
        />
      );
    case "choice":
      return (
        <label>
          {parameter.label}{" "}
          <select
            value={String(value)}
            disabled={parameter.choices.length === 0}
            title={
              parameter.choices.length === 0
                ? "This subject offers nothing to choose"
                : undefined
            }
            onChange={(event: ChangeEvent<HTMLSelectElement>): void =>
              change(event.target.value)
            }
          >
            {parameter.choices.map(
              ({
                id,
                label,
              }: IAutoMovieInspectionPass.IOption): JSX.Element => (
                <option key={id} value={id}>
                  {label}
                </option>
              ),
            )}
          </select>
        </label>
      );
    case "switch":
      return (
        <label>
          <input
            type="checkbox"
            checked={value === true}
            onChange={(event: ChangeEvent<HTMLInputElement>): void =>
              change(event.target.checked)
            }
          />{" "}
          {parameter.label}
        </label>
      );
  }
}

interface IInspectorPassSettingProps {
  /** The setting. */
  readonly parameter: IAutoMovieInspectionPass.IParameter;

  /** Its value in force. */
  readonly value: number | string | boolean;

  /** Take a new value, or throw why it is refused. */
  readonly change: (value: number | string | boolean) => void;
}
