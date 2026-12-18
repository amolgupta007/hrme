import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  Keyboard,
  KeyboardAvoidingView,
  LayoutAnimation,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
  type KeyboardTypeOptions,
  type TextInputProps,
} from "react-native";
import { useSignIn } from "@clerk/clerk-expo";
import { useRouter } from "expo-router";
import { Image } from "expo-image";
import { StatusBar } from "expo-status-bar";
import Constants from "expo-constants";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { normalizePhone } from "@jambahr/shared/phone";

/**
 * Sign-in (store-launch redesign, 18 Dec).
 *
 * - Two clear ways in: a mobile number (+91, SMS code) or a work email (email
 *   code first, password as the fallback when the account has no email code).
 *   Which factors are offered is decided by the Clerk instance settings: phone
 *   sign-in and email codes must be switched on in the Clerk dashboard.
 * - Branded hero (bear on brand teal) that fades in, then shrinks while the
 *   keyboard is open so the field, the button and any error stay in view.
 * - Keyboard: KeyboardAvoidingView uses "padding" on BOTH platforms. Android
 *   edge-to-edge (mandatory from Android 16) means the window no longer
 *   resizes for the keyboard, so the old `undefined` behaviour on Android let
 *   the keyboard cover the field. KAV measures the real overlap, so if a device
 *   does still resize, the padding comes out as zero rather than doubling up.
 */

const BRAND = "#17806D";
const BRAND_PRESSED = "#0E5E4F";
const CREAM = "#FAF6F0";
const INK_900 = "#0B1220";
const INK_400 = "#6A727E";
const LINE = "#E7E9EC";
const DANGER = "#DC2626";

const CODE_LENGTH = 6;
const RESEND_SECONDS = 30;

type Mode = "phone" | "email";
type Stage = "identifier" | "code" | "password";
type CodeFactor =
  | { strategy: "phone_code"; phoneNumberId: string }
  | { strategy: "email_code"; emailAddressId: string };

const bear = require("../../../assets/images/bear.png");

export default function SignIn() {
  const { signIn, setActive, isLoaded } = useSignIn();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const scrollRef = useRef<ScrollView>(null);

  const [mode, setMode] = useState<Mode>("phone");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [stage, setStage] = useState<Stage>("identifier");
  const [factor, setFactor] = useState<CodeFactor | null>(null);
  const [sentTo, setSentTo] = useState("");
  const [resendIn, setResendIn] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [keyboardOpen, setKeyboardOpen] = useState(false);

  // Hero entrance: the bear and the welcome line fade and rise in once.
  // Held in state (lazy init), not a ref, so render never reads a ref.
  const [entrance] = useState(() => new Animated.Value(0));
  useEffect(() => {
    Animated.timing(entrance, { toValue: 1, duration: 450, useNativeDriver: true }).start();
  }, [entrance]);

  // Shrink the hero while the keyboard is open, and keep the card in view.
  useEffect(() => {
    const showEvent = Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow";
    const hideEvent = Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide";
    const show = Keyboard.addListener(showEvent, () => {
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
      setKeyboardOpen(true);
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 60);
    });
    const hide = Keyboard.addListener(hideEvent, () => {
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
      setKeyboardOpen(false);
    });
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  // Resend countdown.
  useEffect(() => {
    if (resendIn <= 0) return;
    const t = setTimeout(() => setResendIn((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [resendIn]);

  if (!isLoaded) return null;

  const phoneE164 = normalizePhone(phone);
  const emailTrimmed = email.trim();
  const canContinue = mode === "phone" ? phoneE164 !== null : /\S+@\S+\.\S+/.test(emailTrimmed);

  function goTo(next: Stage) {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setStage(next);
  }

  function switchMode(next: Mode) {
    if (next === mode) return;
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setMode(next);
    setError(null);
  }

  function backToIdentifier() {
    goTo("identifier");
    setCode("");
    setPassword("");
    setFactor(null);
    setError(null);
  }

  async function sendCode(f: CodeFactor) {
    await signIn!.prepareFirstFactor(f);
    setFactor(f);
    setCode("");
    setResendIn(RESEND_SECONDS);
  }

  async function start() {
    if (!canContinue || busy) return;
    setBusy(true);
    setError(null);
    try {
      const identifier = mode === "phone" ? phoneE164! : emailTrimmed;
      const attempt = await signIn!.create({ identifier });
      const factors = attempt.supportedFirstFactors ?? [];
      const phoneFactor = factors.find((f) => f.strategy === "phone_code");
      const emailFactor = factors.find((f) => f.strategy === "email_code");
      const passwordFactor = factors.find((f) => f.strategy === "password");

      if (mode === "phone") {
        if (phoneFactor && "phoneNumberId" in phoneFactor) {
          await sendCode({ strategy: "phone_code", phoneNumberId: phoneFactor.phoneNumberId });
          setSentTo(formatPhone(identifier));
          goTo("code");
        } else {
          setError(
            "This number isn't set up for code sign-in yet. Use your work email, or ask your HR admin to add your mobile number."
          );
        }
        return;
      }

      if (emailFactor && "emailAddressId" in emailFactor) {
        await sendCode({ strategy: "email_code", emailAddressId: emailFactor.emailAddressId });
        setSentTo(identifier);
        goTo("code");
      } else if (passwordFactor) {
        goTo("password");
      } else {
        setError("No supported sign-in method for this account.");
      }
    } catch (e: unknown) {
      setError(clerkMessage(e));
    } finally {
      setBusy(false);
    }
  }

  async function resend() {
    if (!factor || resendIn > 0 || busy) return;
    setBusy(true);
    setError(null);
    try {
      await sendCode(factor);
    } catch (e: unknown) {
      setError(clerkMessage(e));
    } finally {
      setBusy(false);
    }
  }

  async function finish(
    attemptPromise: Promise<{ status: string | null; createdSessionId: string | null }>
  ) {
    setBusy(true);
    setError(null);
    try {
      const attempt = await attemptPromise;
      if (attempt.status === "complete" && attempt.createdSessionId) {
        await setActive!({ session: attempt.createdSessionId });
        router.replace("/");
      } else {
        setError("Additional verification required. Please contact your HR admin.");
      }
    } catch (e: unknown) {
      setError(clerkMessage(e));
    } finally {
      setBusy(false);
    }
  }

  function verify(value: string) {
    if (!factor || value.length < CODE_LENGTH || busy) return;
    void finish(signIn!.attemptFirstFactor({ strategy: factor.strategy, code: value }));
  }

  function onCodeChange(value: string) {
    const digits = value.replace(/\D/g, "").slice(0, CODE_LENGTH);
    setCode(digits);
    // Auto-submit once the last digit lands (typed, pasted or auto-filled).
    if (digits.length === CODE_LENGTH) verify(digits);
  }

  function signInWithPassword() {
    if (!password || busy) return;
    void finish(signIn!.attemptFirstFactor({ strategy: "password", password }));
  }

  const version = Constants.expoConfig?.version;
  const heroCircle = keyboardOpen ? 64 : 112;

  return (
    <View className="flex-1 bg-canvas">
      {/* Light icons over the teal hero; the root layout's dark style returns
          when this screen unmounts. */}
      <StatusBar style="light" />
      <KeyboardAvoidingView behavior="padding" className="flex-1">
        <ScrollView
          ref={scrollRef}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ flexGrow: 1, paddingBottom: insets.bottom + 16 }}
          showsVerticalScrollIndicator={false}
        >
          {/* Hero */}
          <View
            className="items-center bg-brand px-6"
            style={{
              paddingTop: insets.top + (keyboardOpen ? 16 : 48),
              paddingBottom: keyboardOpen ? 40 : 64,
              borderBottomLeftRadius: 32,
              borderBottomRightRadius: 32,
            }}
          >
            <Animated.View
              className="items-center"
              style={{
                opacity: entrance,
                transform: [
                  { translateY: entrance.interpolate({ inputRange: [0, 1], outputRange: [12, 0] }) },
                ],
              }}
            >
              <View
                className="items-center justify-center rounded-full"
                style={{
                  width: heroCircle,
                  height: heroCircle,
                  backgroundColor: CREAM,
                  shadowColor: "#000",
                  shadowOpacity: 0.18,
                  shadowRadius: 16,
                  shadowOffset: { width: 0, height: 6 },
                  elevation: 6,
                }}
              >
                <Image
                  source={bear}
                  style={{ width: heroCircle * 0.66, height: heroCircle * 0.66 }}
                  contentFit="contain"
                  accessibilityLabel="JambaHR bear logo"
                />
              </View>
              <Text
                className="mt-4 font-bold text-white"
                style={{ fontSize: keyboardOpen ? 20 : 26 }}
              >
                Welcome to JambaHR
              </Text>
              {!keyboardOpen && (
                <Text
                  className="mt-2 text-center text-[15px] leading-5"
                  style={{ color: "#D6ECE7" }}
                >
                  Clock in, apply for leave and see your payslips.
                </Text>
              )}
            </Animated.View>
          </View>

          {/* Card */}
          <View
            className="mx-5 -mt-8 rounded-3xl bg-surface px-5 pb-6 pt-5"
            style={{
              shadowColor: INK_900,
              shadowOpacity: 0.08,
              shadowRadius: 20,
              shadowOffset: { width: 0, height: 8 },
              elevation: 4,
            }}
          >
            {stage === "identifier" && (
              <>
                <Text className="text-[17px] font-semibold text-ink-900">Sign in</Text>
                <Text className="mt-1 text-[14px] text-ink-400">
                  We&apos;ll send you a one-time code.
                </Text>

                <ModeToggle mode={mode} onChange={switchMode} />

                {mode === "phone" ? (
                  <FloatingInput
                    key="phone"
                    label="Mobile number"
                    prefix="+91"
                    value={phone}
                    onChangeText={(v) => setPhone(v.replace(/\D/g, "").slice(0, 10))}
                    keyboardType="number-pad"
                    autoComplete="tel"
                    textContentType="telephoneNumber"
                    returnKeyType="done"
                    onSubmitEditing={() => void start()}
                  />
                ) : (
                  <FloatingInput
                    key="email"
                    label="Work email"
                    value={email}
                    onChangeText={setEmail}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    autoCorrect={false}
                    autoComplete="email"
                    textContentType="emailAddress"
                    returnKeyType="go"
                    onSubmitEditing={() => void start()}
                  />
                )}

                <PrimaryButton
                  label="Send code"
                  busy={busy}
                  disabled={!canContinue}
                  onPress={() => void start()}
                />
              </>
            )}

            {stage === "code" && (
              <>
                <Text className="text-[17px] font-semibold text-ink-900">Enter your code</Text>
                <Text className="mt-1 text-[14px] leading-5 text-ink-400">
                  We sent a {CODE_LENGTH}-digit code to{" "}
                  <Text className="font-semibold text-ink-900">{sentTo}</Text>
                </Text>

                <OtpInput value={code} onChange={onCodeChange} />

                <PrimaryButton
                  label="Verify"
                  busy={busy}
                  disabled={code.length < CODE_LENGTH}
                  onPress={() => verify(code)}
                />

                <View className="mt-4 flex-row items-center justify-between">
                  <Pressable accessibilityRole="button" onPress={backToIdentifier} hitSlop={8}>
                    <Text className="text-[14px] font-semibold text-brand">
                      {mode === "phone" ? "Change number" : "Change email"}
                    </Text>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityState={{ disabled: resendIn > 0 || busy }}
                    onPress={() => void resend()}
                    disabled={resendIn > 0 || busy}
                    hitSlop={8}
                  >
                    <Text
                      className="text-[14px] font-semibold"
                      style={{ color: resendIn > 0 ? INK_400 : BRAND }}
                    >
                      {resendIn > 0 ? `Resend in ${resendIn}s` : "Resend code"}
                    </Text>
                  </Pressable>
                </View>
              </>
            )}

            {stage === "password" && (
              <>
                <Text className="text-[17px] font-semibold text-ink-900">Enter your password</Text>
                <Text className="mt-1 text-[14px] text-ink-400">{emailTrimmed}</Text>
                <FloatingInput
                  label="Password"
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry
                  autoComplete="current-password"
                  textContentType="password"
                  returnKeyType="go"
                  onSubmitEditing={signInWithPassword}
                />
                <PrimaryButton
                  label="Sign in"
                  busy={busy}
                  disabled={!password}
                  onPress={signInWithPassword}
                />
                <Pressable
                  accessibilityRole="button"
                  onPress={backToIdentifier}
                  hitSlop={8}
                  className="mt-4"
                >
                  <Text className="text-[14px] font-semibold text-brand">Use a different email</Text>
                </Pressable>
              </>
            )}

            {error && (
              <Text
                accessibilityLiveRegion="polite"
                className="mt-4 text-[14px] leading-5"
                style={{ color: DANGER }}
              >
                {error}
              </Text>
            )}
          </View>

          {/* Footer */}
          <View className="mt-auto items-center px-6 pt-8">
            <Text className="text-center text-[13px] text-ink-400">
              Trouble signing in? Ask your HR admin.
            </Text>
            {version ? (
              <Text className="mt-1 text-[12px]" style={{ color: "#A3ACB9" }}>
                Version {version}
              </Text>
            ) : null}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

function ModeToggle({ mode, onChange }: { mode: Mode; onChange: (m: Mode) => void }) {
  return (
    <View
      accessibilityRole="tablist"
      className="mt-5 flex-row rounded-xl p-1"
      style={{ backgroundColor: "#F1F3F2" }}
    >
      {(["phone", "email"] as const).map((m) => {
        const active = m === mode;
        return (
          <Pressable
            key={m}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            onPress={() => onChange(m)}
            className="flex-1 items-center rounded-lg py-2.5"
            style={
              active
                ? {
                    backgroundColor: "#FFFFFF",
                    shadowColor: "#000",
                    shadowOpacity: 0.06,
                    shadowRadius: 4,
                    shadowOffset: { width: 0, height: 1 },
                    elevation: 1,
                  }
                : undefined
            }
          >
            <Text
              className="text-[14px] font-semibold"
              style={{ color: active ? INK_900 : INK_400 }}
            >
              {m === "phone" ? "Mobile" : "Email"}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/**
 * Text field whose label sits inside the box like a placeholder, then floats
 * up above the text on focus (or once there is a value), so the label never
 * disappears while typing.
 */
function FloatingInput({
  label,
  prefix,
  value,
  onChangeText,
  keyboardType,
  ...rest
}: {
  label: string;
  prefix?: string;
  value: string;
  onChangeText: (v: string) => void;
  keyboardType?: KeyboardTypeOptions;
} & Omit<TextInputProps, "value" | "onChangeText" | "keyboardType" | "placeholder">) {
  const [focused, setFocused] = useState(false);
  const inputRef = useRef<TextInput>(null);
  const lifted = focused || value.length > 0;
  const [anim] = useState(() => new Animated.Value(lifted ? 1 : 0));

  useEffect(() => {
    Animated.timing(anim, {
      toValue: lifted ? 1 : 0,
      duration: 160,
      // `top` and `fontSize` aren't supported by the native driver.
      useNativeDriver: false,
    }).start();
  }, [anim, lifted]);

  return (
    <Pressable
      onPress={() => inputRef.current?.focus()}
      className="mt-4 rounded-xl bg-surface px-4"
      style={{
        height: 60,
        borderWidth: focused ? 2 : 1,
        borderColor: focused ? BRAND : LINE,
        justifyContent: "center",
      }}
    >
      <Animated.Text
        pointerEvents="none"
        style={{
          position: "absolute",
          left: 16,
          top: anim.interpolate({ inputRange: [0, 1], outputRange: [19, 8] }),
          fontSize: anim.interpolate({ inputRange: [0, 1], outputRange: [16, 12] }),
          color: focused ? BRAND : INK_400,
          fontWeight: "500",
        }}
      >
        {label}
      </Animated.Text>
      <View className="flex-row items-center" style={{ marginTop: 16 }}>
        {prefix && lifted ? (
          <Text className="mr-1.5 text-[16px] font-semibold text-ink-900">{prefix}</Text>
        ) : null}
        <TextInput
          ref={inputRef}
          value={value}
          onChangeText={onChangeText}
          keyboardType={keyboardType}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          className="flex-1 py-0 text-[16px] text-ink-900"
          style={{ height: 26, textAlignVertical: "center" }}
          selectionColor={BRAND}
          cursorColor={BRAND}
          accessibilityLabel={label}
          {...rest}
        />
      </View>
    </Pressable>
  );
}

/**
 * Six digit boxes driven by one hidden input, so paste and SMS / email code
 * auto-fill (iOS oneTimeCode, Android sms-otp) fill every box at once.
 */
function OtpInput({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const inputRef = useRef<TextInput>(null);
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => inputRef.current?.focus(), 250);
    return () => clearTimeout(t);
  }, []);

  return (
    <Pressable
      accessibilityLabel={`Verification code, ${value.length} of ${CODE_LENGTH} digits entered`}
      onPress={() => inputRef.current?.focus()}
      className="mt-5 flex-row justify-between"
    >
      {Array.from({ length: CODE_LENGTH }).map((_, i) => {
        const char = value[i] ?? "";
        const active = focused && i === Math.min(value.length, CODE_LENGTH - 1);
        return (
          <View
            key={i}
            className="items-center justify-center rounded-xl bg-surface"
            style={{
              width: 46,
              height: 56,
              borderWidth: active ? 2 : 1,
              borderColor: active ? BRAND : char ? "#B8C2BF" : LINE,
            }}
          >
            <Text className="text-[22px] font-semibold text-ink-900">{char}</Text>
          </View>
        );
      })}
      <TextInput
        ref={inputRef}
        value={value}
        onChangeText={onChange}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        keyboardType="number-pad"
        textContentType="oneTimeCode"
        autoComplete={Platform.OS === "android" ? "sms-otp" : "one-time-code"}
        maxLength={CODE_LENGTH}
        caretHidden
        style={{ position: "absolute", width: 1, height: 1, opacity: 0 }}
      />
    </Pressable>
  );
}

function PrimaryButton({
  label,
  busy,
  disabled,
  onPress,
}: {
  label: string;
  busy: boolean;
  disabled?: boolean;
  onPress: () => void;
}) {
  const off = disabled === true || busy;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      // Announces "dimmed"/"busy" rather than leaving a screen-reader user
      // tapping a button that silently does nothing mid-request.
      accessibilityState={{ disabled: off, busy }}
      disabled={off}
      onPress={onPress}
      className="mt-5 items-center justify-center rounded-xl"
      style={({ pressed }) => ({
        height: 54,
        backgroundColor: pressed ? BRAND_PRESSED : BRAND,
        opacity: off && !busy ? 0.45 : 1,
      })}
    >
      {busy ? (
        <ActivityIndicator color="#fff" />
      ) : (
        <Text className="text-[16px] font-semibold text-white">{label}</Text>
      )}
    </Pressable>
  );
}

function formatPhone(e164: string): string {
  // +91XXXXXXXXXX -> +91 XXXXX XXXXX
  const m = /^\+91(\d{5})(\d{5})$/.exec(e164);
  return m ? `+91 ${m[1]} ${m[2]}` : e164;
}

function clerkMessage(e: unknown): string {
  const err = e as { errors?: { longMessage?: string; message?: string }[] };
  return (
    err?.errors?.[0]?.longMessage ??
    err?.errors?.[0]?.message ??
    "Sign-in failed. Please try again."
  );
}
