/** ZXP signing types. */

/** A timestamp authority URL (or a shorthand). */
export type ZxpTsa = 'digicert' | 'apple' | string | false;

/** Self-signed certificate details for `ZXPSignCmd -selfSignedCert`. */
export interface ZxpCertDetails {
    country: string;
    /** State or province (`ZXPSignCmd` requires one; defaults to the country code). */
    province: string;
    organization: string;
    name: string;
}

/** ZXP signing configuration. */
export interface ZxpSigningOptions {
    /** Path to `ZXPSignCmd` (falls back to `ZXPSIGNCMD` / a bundled binary). */
    signCmd?: string;
    /** Certificate path (falls back to `ZXP_CERT`). */
    cert?: string;
    /** Certificate password (falls back to `ZXP_PASSWORD`). */
    password?: string;
    /** Timestamp authority (default `digicert`). */
    tsa?: ZxpTsa;
    /**
     * When the TSA is unreachable, retry the signature without a timestamp
     * instead of failing.
     */
    allowSkipTsa?: boolean;
    /** Generate a self-signed cert at `cert` when it does not exist. */
    generateCert?: boolean;
    /** Details for a generated self-signed certificate. */
    certDetails?: Partial<ZxpCertDetails>;
    /**
     * Fall back to the `ZXPSignCmd` binary (shamelessly from `bold-cep`)
     * bundled with `@tochii/cep-build` (default `true`).
     * Set `false` to require an explicit `signCmd`/`ZXPSIGNCMD`.
     */
    bundled?: boolean;
}

/** The outcome of a signing attempt. */
export interface ZxpSignResult {
    signed: boolean;
    /** Why signing did not happen (`no-signer`, `no-cert`, `error`). */
    reason?: 'no-signer' | 'no-cert' | 'error';
    /** The TSA URL used, or `false` when unsigned/untimestamped. */
    tsa?: ZxpTsa;
    /** Whether a self-signed cert was generated. */
    generatedCert: boolean;
    /** Error message when signing failed. */
    error?: string;
}

/** Runs a signing command (`execFileSync` by default). */
export type ZxpExec = (cmd: string, args: string[]) => void;
