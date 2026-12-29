import { Fragment, type ReactNode } from "react";
import { describeSettings } from "@/settings/describe";

/** The descriptions use backticks for names, like the rest of the docs. */
function withCode(text: string): ReactNode {
  return text.split("`").map((part, index) => (index % 2 === 1 ? <code key={index}>{part}</code> : <Fragment key={index}>{part}</Fragment>));
}

export function SettingsTable() {
  return (
    <table>
      <thead>
        <tr>
          <th>Setting</th>
          <th>What it does</th>
          <th>Default</th>
          <th>Values</th>
        </tr>
      </thead>
      <tbody>
        {describeSettings().map(({ name, env, about, initial, allowed }) => (
          <tr key={name} id={name}>
            <td>
              <code>{name}</code>
              <br />
              <code>{env}</code>
            </td>
            <td>{withCode(about)}</td>
            <td>{initial}</td>
            <td>{allowed}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
