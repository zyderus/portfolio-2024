'use client';
import { useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'react-toastify';
import { RATE_LIMIT_INTERVAL } from '@/lib/constants/constants';
import { CONTACT_LIMITS } from '@/lib/constants/contact';
import type { ContactFormValues, JsonType, LangProps } from '@/lib/types';
import CountdownButton from '@/components/ui/countdown-button';
import Turnstile, { type TurnstileHandle } from '@/components/ui/turnstile';

// TODO: add error text

interface FormField {
  id: keyof ContactFormValues;
  type: string;
  placeholder?: string;
  autocomplete?: 'on' | '';
  required?: boolean;
}

const contactFormFields: FormField[] = [
  {
    id: 'name',
    type: 'text',
    placeholder: 'Name',
    autocomplete: 'on',
    required: true,
  },
  {
    id: 'email',
    type: 'email',
    placeholder: 'example@domain.com',
    autocomplete: 'on',
    required: true,
  },
  {
    id: 'message',
    type: 'textarea',
    placeholder: 'Type your message',
    autocomplete: 'on',
    required: true,
  },
];

interface ContactFormProps extends LangProps {
  dictionary: JsonType;
}

export default function ContactForm({ dictionary, lang }: ContactFormProps) {
  const [remainingTime, setRemainingTime] = useState(0);
  const [token, setToken] = useState('');
  const turnstileRef = useRef<TurnstileHandle>(null);

  const verificationFailed =
    dictionary.verificationFailed ||
    'Verification is not complete. Wait a moment or reload the page, then try again.';
  const sendFailed =
    dictionary.sendFailed ||
    'Your message could not be sent. Please try again later.';

  const {
    register,
    handleSubmit,
    formState: { isSubmitting },
    reset,
  } = useForm<ContactFormValues>();

  async function submitForm(data: ContactFormValues) {
    if (!token) {
      toast.error(verificationFailed);
      return;
    }

    try {
      const response = await fetch('/api/email', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ ...data, token, lang }),
      });

      if (response.ok) {
        toast.success(`${data.name}, ${dictionary.successfullySent}`);
        reset();
        setRemainingTime(RATE_LIMIT_INTERVAL);
      } else if (response.status === 403) {
        toast.error(verificationFailed);
      } else if (response.status >= 500) {
        toast.error(sendFailed);
      } else {
        const data = await response.json();
        toast(data.error);
        const remaining = response.headers.get('X-RateLimit-Remaining');
        if (remaining) {
          setRemainingTime(Math.ceil(+remaining / 1000));
        }
      }
    } catch (error) {
      toast.error(sendFailed);
    } finally {
      // Tokens are single use, so every attempt needs a new one
      turnstileRef.current?.reset();
    }
  }

  return (
    <form
      onSubmit={handleSubmit(submitForm)}
      className='space-y-8 max-w-[640px] mx-auto text-sm xs:text-base'
    >
      <div className='flex flex-wrap justify-between gap-8'>
        {contactFormFields.map(
          ({ id, type, placeholder, autocomplete, required }: FormField, i) =>
            type === 'textarea' ? (
              <textarea
                key={i}
                rows={4}
                maxLength={CONTACT_LIMITS[id]}
                id={id}
                placeholder={dictionary[id] || placeholder}
                aria-label={dictionary[id] || placeholder}
                className='w-full resize-none rounded-xl border-2 border-color-primary/20 bg-bg-secondary py-1 xs:py-2 sm:py-3 px-2 xs:px-3 sm:px-6 outline-none focus:border-accent'
                {...register(id, { required })}
              ></textarea>
            ) : (
              <input
                key={i}
                type={type}
                maxLength={CONTACT_LIMITS[id]}
                id={id}
                autoComplete={autocomplete}
                placeholder={dictionary[id] || placeholder}
                aria-label={dictionary[id] || placeholder}
                className='w-full sm:w-auto sm:flex-grow rounded-xl border-2 border-color-primary/20 bg-bg-secondary py-1 xs:py-2 sm:py-3 px-2 xs:px-3 sm:px-6 outline-none focus:border-accent'
                {...register(id, { required })}
              />
            )
        )}
      </div>
      <Turnstile ref={turnstileRef} lang={lang} onToken={setToken} />
      <CountdownButton
        loading={isSubmitting}
        remainingTime={remainingTime}
        dictionary={dictionary?.button}
        className='w-full sm:w-1/3'
      />
    </form>
  );
}
