import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { registerUser } from '../../services/authService';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

function SignupPage() {
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    password: '',
    confirmPassword: '',
  });
  const [errors, setErrors] = useState({});
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors(prev => ({ ...prev, [name]: '' }));
  };

  const validateForm = () => {
    const newErrors = {};
    if (!formData.fullName) newErrors.fullName = 'Full name is required';
    if (!formData.email) newErrors.email = 'Email is required';
    else if (!/\S+@\S+\.\S+/.test(formData.email)) newErrors.email = 'Email is invalid';
    if (!formData.password) newErrors.password = 'Password is required';
    else if (formData.password.length < 8) newErrors.password = 'Password must be at least 8 characters';
    else if (!/(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9])/.test(formData.password))
      newErrors.password = 'Password must include uppercase, lowercase, and numbers';
    if (!formData.confirmPassword) newErrors.confirmPassword = 'Please confirm your password';
    else if (formData.password !== formData.confirmPassword) newErrors.confirmPassword = 'Passwords do not match';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;
    setIsLoading(true);
    try {
      const data = await registerUser({ name: formData.fullName, email: formData.email, password: formData.password });
      if (data) navigate('/login');
    } catch (error) {
      setErrors({ general: error.message || 'Registration failed. Please try again.' });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-muted/30 p-4">
      <div className="flex w-full max-w-4xl rounded-xl overflow-hidden shadow-lg">
        {/* Left panel — form */}
        <Card className="flex-1 rounded-none border-0 shadow-none">
          <CardHeader className="text-center pt-10">
            <CardTitle className="text-3xl">Create an Account</CardTitle>
            <CardDescription>Join Trip Planner to start planning your next adventure</CardDescription>
          </CardHeader>
          <CardContent className="pb-10 px-8 space-y-4">
            {errors.general && (
              <div className="bg-destructive/10 text-destructive text-sm px-4 py-3 rounded-lg">
                {errors.general}
              </div>
            )}
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="fullName">Full Name</Label>
                <Input id="fullName" name="fullName" placeholder="Jane Doe"
                  value={formData.fullName} onChange={handleChange} aria-invalid={!!errors.fullName} />
                {errors.fullName && <p className="text-xs text-destructive">{errors.fullName}</p>}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="email">Email Address</Label>
                <Input id="email" name="email" type="email" placeholder="you@example.com"
                  value={formData.email} onChange={handleChange} aria-invalid={!!errors.email} />
                {errors.email && <p className="text-xs text-destructive">{errors.email}</p>}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="password">Password</Label>
                <Input id="password" name="password" type="password" placeholder="••••••••"
                  value={formData.password} onChange={handleChange} aria-invalid={!!errors.password} />
                {errors.password && <p className="text-xs text-destructive">{errors.password}</p>}
                <p className="text-xs text-muted-foreground">
                  At least 8 characters with uppercase, lowercase, and numbers
                </p>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="confirmPassword">Confirm Password</Label>
                <Input id="confirmPassword" name="confirmPassword" type="password" placeholder="••••••••"
                  value={formData.confirmPassword} onChange={handleChange} aria-invalid={!!errors.confirmPassword} />
                {errors.confirmPassword && <p className="text-xs text-destructive">{errors.confirmPassword}</p>}
              </div>
              <p className="text-xs text-muted-foreground">
                By creating an account you agree to our{' '}
                <a href="/terms" className="underline hover:text-foreground">Terms</a> and{' '}
                <a href="/privacy" className="underline hover:text-foreground">Privacy Policy</a>.
              </p>
              <Button type="submit" className="w-full" size="lg" disabled={isLoading}>
                {isLoading ? 'Creating Account…' : 'Create Account'}
              </Button>
            </form>
            <p className="text-center text-sm text-muted-foreground">
              Already have an account?{' '}
              <Link to="/login" className="text-primary font-semibold hover:underline">Sign in</Link>
            </p>
          </CardContent>
        </Card>

        {/* Right panel */}
        <div className="hidden md:flex flex-1 items-center justify-center bg-primary text-primary-foreground p-10 flex-col text-center">
          <h2 className="text-4xl font-bold mb-4">Start Your Journey</h2>
          <p className="text-lg opacity-90 mb-8">Create unforgettable travel experiences</p>
          <ul className="space-y-3 text-left">
            {['Plan trips to amazing destinations', 'Get personalised travel recommendations', 'Save and share your itineraries'].map(f => (
              <li key={f} className="flex items-center gap-3">
                <span className="text-xl">✓</span>
                <span>{f}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

export default SignupPage;