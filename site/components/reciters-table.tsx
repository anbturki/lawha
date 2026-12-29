import { RECITER_IDS, RECITER_NAMES } from "@/reciters/constants";

export function RecitersTable() {
  return (
    <table>
      <thead>
        <tr>
          <th>Number</th>
          <th>Reciter</th>
          <th>In Arabic</th>
        </tr>
      </thead>
      <tbody>
        {RECITER_IDS.map((id) => (
          <tr key={id}>
            <td>{id}</td>
            <td>{RECITER_NAMES[id].latin}</td>
            <td lang="ar" dir="rtl">
              {RECITER_NAMES[id].arabic}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
