import AuthSplitShell from '@/Components/Auth/AuthSplitShell';

export default function Login({
    status,
    canResetPassword,
}: {
    status?: string;
    canResetPassword: boolean;
}) {
    return (
        <AuthSplitShell
            initialMode="login"
            status={status}
            canResetPassword={canResetPassword}
        />
    );
}
