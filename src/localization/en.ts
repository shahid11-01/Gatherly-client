//영어 번역

const en = {
    //Language
    chooseLanguage: "Choose Your Language",
    languageSubtitle: "Select your preferred language",

    continue: "Continue",

    //Login
    welcomeBack: "Welcome Back!",
    signInSubtitle: "Sign in to continue exploring",

 
    email: "Email",
    enterEmail: "Enter your email",

    password: "Password",
    enterPassword: "Enter your password",

    forgotPassword: "Forgot Password?",

    signIn: "Sign In",

    orContinue: "or continue with",

    noAccount: "Don't have an account?",
    signUp: "Sign Up",

    // Register
    createAccount: "Create Account",

    registerSubtitle: "Join thousands of event lovers",

    fullName: "Full Name",
    enterName: "Enter your full name",

    agreeTerms: "I agree to the Terms of Service and Privacy Policy",

    alreadyAccount: "Already have an account?",
    registerSuccess: "Registration successful! Please sign in.",
    registerFailed: "Registration failed.",
    phone: "Phone number",
     
    validation: {
        email:{
             required: "Please enter your email.",
             invalid: "Invalid email format.",
        },

        password: {
            required:"Please enter your password",
            length: "Password must be at least 8 characters",
        },
        name: {
            required: "Please enter your name.",
            length: "Name must contain at least 2 characters.",
        },

        terms: {
            required: "Please agree to the Terms of Service.",
        },
        phone: {
            required: "Please enter your phone number.",
            invalid: "Phone number must look like 010-1234-5678.",
        },

    }
};
export default en;