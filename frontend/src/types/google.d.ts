// Google Identity Services (script https://accounts.google.com/gsi/client), partie utilisée.
interface GoogleCredentialResponse {
  credential: string;
}
interface Window {
  google?: {
    accounts: {
      id: {
        initialize(o: {
          client_id: string;
          callback: (r: GoogleCredentialResponse) => void;
          ux_mode?: 'popup' | 'redirect';
          auto_select?: boolean;
          cancel_on_tap_outside?: boolean;
        }): void;
        renderButton(
          el: HTMLElement,
          o: {
            type?: 'standard' | 'icon';
            theme?: 'outline' | 'filled_blue' | 'filled_black';
            size?: 'large' | 'medium' | 'small';
            text?: 'signin_with' | 'signup_with' | 'continue_with' | 'signin';
            shape?: 'rectangular' | 'pill' | 'circle' | 'square';
            logo_alignment?: 'left' | 'center';
            width?: number;
            locale?: string;
          },
        ): void;
      };
    };
  };
}
