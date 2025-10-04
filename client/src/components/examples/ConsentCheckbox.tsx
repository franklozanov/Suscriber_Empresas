import { useState } from "react";
import { ConsentCheckbox } from "../ConsentCheckbox";

export default function ConsentCheckboxExample() {
  const [checked, setChecked] = useState(false);

  return (
    <div className="p-4 max-w-md">
      <ConsentCheckbox checked={checked} onCheckedChange={setChecked} />
    </div>
  );
}
