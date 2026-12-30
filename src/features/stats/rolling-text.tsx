const DIGIT = /^\d$/;

// CSS draws the characters, so the caller adds the real value
export function RollingText({ text }: { text: string }) {
  const chars = Array.from(text);

  return (
    <span aria-hidden="true">
      {chars.map((char, index) => {
        // From the end, so digits keep their place when the number grows
        const place = chars.length - index;

        return DIGIT.test(char) ? (
          <span key={`digit-${place}`} data-char={char} className="rolling-digit">
            <span className="rolling-strip" style={{ translate: `0 ${-Number(char)}lh` }} />
          </span>
        ) : (
          <span key={`char-${place}`} data-char={char} className="rolling-char" />
        );
      })}
    </span>
  );
}
