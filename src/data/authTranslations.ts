import type { Language } from "@/types/press";

export type AuthText = {
  signInTitle: string;
  signUpTitle: string;
  forgotTitle: string;
  resetTitle: string;
  verifyTitle: string;
  name: string;
  email: string;
  password: string;
  newPassword: string;
  passwordHint: string;
  signInCta: string;
  signUpCta: string;
  forgotCta: string;
  resetCta: string;
  forgotLink: string;
  toSignUp: string;
  toSignIn: string;
  working: string;
  errorGeneric: string;
  errorCredentials: string;
  errorExists: string;
  errorRateLimited: string;
  errorPassword: string;
  forgotSent: string;
  resetDone: string;
  resetInvalid: string;
  verifySent: string;
  verifyDone: string;
  verifyFailed: string;
  verifyNeedSignIn: string;
  resendCta: string;
  staffOnly: string;
  signedOut: string;
  welcome: (name: string) => string;
  backHome: string;
  close: string;
  signedInAs: string;
  staffSignIn: string;
};

export const AUTH_TEXT: Record<Language, AuthText> = {
  en: {
    signInTitle: "Sign in",
    signUpTitle: "Create your account",
    forgotTitle: "Reset your password",
    resetTitle: "Choose a new password",
    verifyTitle: "Verify your email",
    name: "Full name",
    email: "Email",
    password: "Password",
    newPassword: "New password",
    passwordHint: "10–128 characters",
    signInCta: "Sign in",
    signUpCta: "Create account",
    forgotCta: "Send reset link",
    resetCta: "Set new password",
    forgotLink: "Forgot password?",
    toSignUp: "New here? Create an account",
    toSignIn: "Already have an account? Sign in",
    working: "Please wait…",
    errorGeneric: "Something went wrong. Please try again.",
    errorCredentials: "Email or password is incorrect.",
    errorExists: "An account with this email already exists. Sign in instead.",
    errorRateLimited: "Too many attempts. Please wait a minute and try again.",
    errorPassword: "Use a password of 10–128 characters.",
    forgotSent: "If an account exists for that email, we've sent a link to reset the password.",
    resetDone: "Your password has been updated. You can sign in now.",
    resetInvalid: "This reset link is invalid or has expired. Ask for a new one.",
    verifySent: "We've sent a verification link to your email address.",
    verifyDone: "Your email address is verified. Thank you!",
    verifyFailed: "This verification link is invalid or has expired.",
    verifyNeedSignIn: "Sign in to send a new verification link.",
    resendCta: "Send verification email",
    staffOnly: "That workspace is for ORBIX staff accounts.",
    signedOut: "You've signed out.",
    welcome: (name) => `Welcome, ${name}`,
    backHome: "Back to ORBIX Press",
    close: "Close",
    signedInAs: "Signed in as",
    staffSignIn: "Staff sign in",
  },
  ms: {
    signInTitle: "Log masuk",
    signUpTitle: "Cipta akaun anda",
    forgotTitle: "Tetapkan semula kata laluan",
    resetTitle: "Pilih kata laluan baharu",
    verifyTitle: "Sahkan e-mel anda",
    name: "Nama penuh",
    email: "E-mel",
    password: "Kata laluan",
    newPassword: "Kata laluan baharu",
    passwordHint: "10–128 aksara",
    signInCta: "Log masuk",
    signUpCta: "Cipta akaun",
    forgotCta: "Hantar pautan",
    resetCta: "Tetapkan kata laluan",
    forgotLink: "Lupa kata laluan?",
    toSignUp: "Baharu di sini? Cipta akaun",
    toSignIn: "Sudah ada akaun? Log masuk",
    working: "Sila tunggu…",
    errorGeneric: "Ada masalah. Sila cuba lagi.",
    errorCredentials: "E-mel atau kata laluan tidak betul.",
    errorExists: "Akaun dengan e-mel ini sudah wujud. Sila log masuk.",
    errorRateLimited: "Terlalu banyak cubaan. Tunggu seminit dan cuba lagi.",
    errorPassword: "Gunakan kata laluan 10–128 aksara.",
    forgotSent: "Jika akaun wujud untuk e-mel itu, kami telah menghantar pautan untuk menetapkan semula kata laluan.",
    resetDone: "Kata laluan anda telah dikemas kini. Anda boleh log masuk sekarang.",
    resetInvalid: "Pautan ini tidak sah atau telah tamat tempoh. Minta pautan baharu.",
    verifySent: "Kami telah menghantar pautan pengesahan ke e-mel anda.",
    verifyDone: "E-mel anda telah disahkan. Terima kasih!",
    verifyFailed: "Pautan pengesahan ini tidak sah atau telah tamat tempoh.",
    verifyNeedSignIn: "Log masuk untuk menghantar pautan pengesahan baharu.",
    resendCta: "Hantar e-mel pengesahan",
    staffOnly: "Ruang kerja itu untuk akaun kakitangan ORBIX.",
    signedOut: "Anda telah log keluar.",
    welcome: (name) => `Selamat datang, ${name}`,
    backHome: "Kembali ke ORBIX Press",
    close: "Tutup",
    signedInAs: "Log masuk sebagai",
    staffSignIn: "Log masuk kakitangan",
  },
  zh: {
    signInTitle: "登录",
    signUpTitle: "创建账户",
    forgotTitle: "重设密码",
    resetTitle: "设置新密码",
    verifyTitle: "验证电子邮箱",
    name: "全名",
    email: "电子邮箱",
    password: "密码",
    newPassword: "新密码",
    passwordHint: "10–128 个字符",
    signInCta: "登录",
    signUpCta: "创建账户",
    forgotCta: "发送重设链接",
    resetCta: "设置新密码",
    forgotLink: "忘记密码？",
    toSignUp: "第一次来？创建账户",
    toSignIn: "已有账户？登录",
    working: "请稍候…",
    errorGeneric: "出了点问题，请再试一次。",
    errorCredentials: "电子邮箱或密码不正确。",
    errorExists: "该电子邮箱已有账户，请直接登录。",
    errorRateLimited: "尝试次数过多，请稍等一分钟再试。",
    errorPassword: "密码长度须为 10–128 个字符。",
    forgotSent: "如果该电子邮箱有账户，我们已发送重设密码的链接。",
    resetDone: "密码已更新，现在可以登录。",
    resetInvalid: "此重设链接无效或已过期，请重新申请。",
    verifySent: "我们已将验证链接发送到您的电子邮箱。",
    verifyDone: "您的电子邮箱已验证，谢谢！",
    verifyFailed: "此验证链接无效或已过期。",
    verifyNeedSignIn: "请先登录，再发送新的验证链接。",
    resendCta: "发送验证邮件",
    staffOnly: "该工作区仅限 ORBIX 员工账户。",
    signedOut: "您已退出登录。",
    welcome: (name) => `欢迎，${name}`,
    backHome: "返回 ORBIX Press",
    close: "关闭",
    signedInAs: "当前登录",
    staffSignIn: "员工登录",
  },
};

/** Map a Better Auth client error to a message that leaks nothing (SEC-AU-3). */
export function authErrorMessage(
  text: AuthText,
  error: { status?: number; code?: string } | null | undefined,
): string {
  if (!error) return text.errorGeneric;
  if (error.status === 429) return text.errorRateLimited;
  switch (error.code) {
    case "INVALID_EMAIL_OR_PASSWORD":
      return text.errorCredentials;
    case "USER_ALREADY_EXISTS":
    case "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL":
      return text.errorExists;
    case "PASSWORD_TOO_SHORT":
    case "PASSWORD_TOO_LONG":
      return text.errorPassword;
    case "INVALID_TOKEN":
      return text.resetInvalid;
    default:
      return text.errorGeneric;
  }
}
