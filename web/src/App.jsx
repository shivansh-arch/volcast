import { useState } from "react";

import CurrencySwitch from "./CurrencySwitch";
import Forecast from "./Forecast";
import Header from "./Header";
import { useHash, useSaved } from "./hooks";
import TrackRecord from "./TrackRecord";

// The frame around both pages. The end of the address says which page to show:
// "/" is the forecast, "/#track-record" is the track record.
export default function App() {
  const onRecord = useHash() === "#track-record";
  const [picked, setPicked] = useState(null); // a past date, or null for today
  const [currency, setCurrency] = useSaved("currency", "INR");

  return (
    <div className="pb-16 font-sans text-[17px] leading-normal text-ink lg:pb-0">
      <Header onRecord={onRecord}>
        {!onRecord && <CurrencySwitch value={currency} onChange={setCurrency} />}
      </Header>
      {onRecord ? <TrackRecord /> : <Forecast picked={picked} onPick={setPicked} currency={currency} />}
    </div>
  );
}
