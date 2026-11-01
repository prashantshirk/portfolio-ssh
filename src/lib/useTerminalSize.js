import { useEffect, useState } from 'react';
import { useStdout } from 'ink';

export default function useTerminalSize() {
  const { stdout } = useStdout();
  const read = () => ({
    width: Math.max(20, stdout.columns || 80),
    height: Math.max(8, (stdout.rows || 24) - 1),
  });
  const [size, setSize] = useState(read);

  useEffect(() => {
    const update = () => setSize(read());
    stdout.on('resize', update);
    update();
    return () => stdout.off('resize', update);
  }, [stdout]);

  return size;
}
