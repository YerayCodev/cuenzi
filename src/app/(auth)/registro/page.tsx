import type { Metadata } from "next";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { signup } from "../actions";
import { AuthForm } from "../auth-form";

export const metadata: Metadata = { title: "Crear cuenta · Cuenzi" };

export default function RegistroPage() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Crea tu cuenta</CardTitle>
        <CardDescription>Empieza a controlar tus ingresos y gastos.</CardDescription>
      </CardHeader>
      <CardContent>
        <AuthForm mode="signup" action={signup} />
      </CardContent>
    </Card>
  );
}
