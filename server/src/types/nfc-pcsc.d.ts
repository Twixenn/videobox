declare module 'nfc-pcsc' {
  import { EventEmitter } from 'events';

  interface Card {
    uid: string;
    [key: string]: unknown;
  }

  interface Reader extends EventEmitter {
    reader: { name: string };
    on(event: 'card', listener: (card: Card) => void): this;
    on(event: 'card.off', listener: (card: Card) => void): this;
    on(event: 'error', listener: (err: Error) => void): this;
    on(event: 'end', listener: () => void): this;
  }

  class NFC extends EventEmitter {
    on(event: 'reader', listener: (reader: Reader) => void): this;
    on(event: 'error', listener: (err: Error) => void): this;
  }

  export { NFC };
}
