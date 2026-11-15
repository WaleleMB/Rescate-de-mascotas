import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { X, Send, CheckCircle2, PawPrint, Lock } from 'lucide-react';
import { Pet, AdoptionQuestion } from '../types';
import confetti from 'canvas-confetti';

interface AdoptionModalProps {
  pet: Pet | null;
  onClose: () => void;
}

export const AdoptionModal: React.FC<AdoptionModalProps> = ({ pet, onClose }) => {
  const { currentUser, shelters, submitApplication, setAuthModalOpen } = useApp();

  const [phone, setPhone] = useState(currentUser?.phone || '');
  const [address, setAddress] = useState(currentUser?.locationZone || '');
  const [answers, setAnswers] = useState<Record<string, any>>({});
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (currentUser) {
      setPhone(prev => prev || currentUser.phone || '');
      setAddress(prev => prev || currentUser.locationZone || '');
    }
  }, [currentUser]);

  if (!pet) return null;

  const targetShelter = shelters.find(s => s.id === pet.shelterId);
  const questions: AdoptionQuestion[] = targetShelter?.shelterData?.customQuestions || [];

  const handleAnswerChange = (questionId: string, val: any) => {
    setAnswers(prev => ({ ...prev, [questionId]: val }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) {
      setAuthModalOpen(true);
      return;
    }

    await submitApplication({
      petId: pet.id,
      petName: pet.name,
      petPhoto: pet.photos[0] || '',
      shelterId: pet.shelterId,
      adopterId: currentUser.id,
      adopterName: currentUser.displayName,
      adopterEmail: currentUser.email,
      adopterPhone: phone,
      adopterAddress: address,
      answers
    });

    try {
      confetti({
        particleCount: 60,
        spread: 60,
        origin: { y: 0.6 }
      });
    } catch {}

    setSubmitted(true);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/60 backdrop-blur-xs overflow-y-auto">
      <div 
        className="relative w-full max-w-xl bg-white rounded-3xl shadow-2xl border border-stone-200 overflow-hidden my-8 p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-full text-stone-400 hover:text-stone-700 hover:bg-stone-100 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {!currentUser ? (
          <div className="text-center py-8 space-y-4">
            <div className="w-14 h-14 rounded-full bg-amber-50 text-[#C85A32] flex items-center justify-center mx-auto border border-amber-200">
              <Lock className="w-6 h-6" />
            </div>
            <h3 className="font-serif text-xl font-bold text-stone-900">
              Inicia sesión para postularte
            </h3>
            <p className="text-xs text-stone-600 max-w-sm mx-auto">
              Para enviar una solicitud formal a {pet.shelterName} por {pet.name}, ingresa con tu cuenta de adoptante.
            </p>
            <button
              onClick={() => {
                onClose();
                setAuthModalOpen(true);
              }}
              className="py-2.5 px-6 rounded-xl bg-[#C85A32] hover:bg-[#B34E27] text-white font-semibold text-xs"
            >
              Iniciar Sesión / Crear Cuenta
            </button>
          </div>
        ) : submitted ? (
          <div className="text-center py-8">
            <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto mb-4">
              <CheckCircle2 className="w-10 h-10" />
            </div>
            <h3 className="font-display text-2xl font-bold text-stone-900">
              ¡Postulación enviada a {pet.shelterName}!
            </h3>
            <p className="mt-2 text-stone-600 text-sm max-w-md mx-auto">
              El refugio revisará tus respuestas en tiempo real y actualizará el estado ("En revisión", "Aceptada" o "Rechazada").
            </p>
            <div className="mt-6 flex justify-center">
              <button
                onClick={onClose}
                className="py-2.5 px-6 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-semibold text-sm transition-colors"
              >
                Volver al catálogo
              </button>
            </div>
          </div>
        ) : (
          <div>
            <div className="flex items-center gap-3 pb-4 border-b border-stone-100">
              {pet.photos[0] ? (
                <img
                  src={pet.photos[0]}
                  alt={pet.name}
                  className="w-14 h-14 rounded-2xl object-cover border border-stone-200"
                />
              ) : (
                <div className="w-14 h-14 rounded-2xl bg-stone-100 border border-stone-200 flex items-center justify-center">
                  <PawPrint className="w-6 h-6 text-stone-400" />
                </div>
              )}
              <div>
                <span className="text-xs uppercase font-bold tracking-wider text-amber-600">Formulario Oficial</span>
                <h3 className="font-display text-xl font-bold text-stone-900">
                  Postularme para adoptar a {pet.name}
                </h3>
                <p className="text-xs text-stone-500">Refugio receptor: {pet.shelterName}</p>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              {/* Applicant contact data */}
              <div className="bg-stone-50 p-3.5 rounded-2xl border border-stone-200/70 space-y-3">
                <span className="text-xs font-bold text-stone-700 uppercase tracking-wider block">
                  1. Tus datos de contacto (Adoptante)
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-stone-600 mb-1">Nombre Completo</label>
                    <input
                      type="text"
                      disabled
                      value={currentUser.displayName}
                      className="w-full text-xs p-2.5 rounded-xl bg-stone-200/60 border border-stone-300 text-stone-700"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-stone-600 mb-1">Teléfono de Contacto</label>
                    <input
                      type="tel"
                      required
                      placeholder="+54 9 11 ..."
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="w-full text-xs p-2.5 rounded-xl bg-white border border-stone-300 focus:outline-none focus:ring-2 focus:ring-amber-500 text-stone-800"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-stone-600 mb-1">Zona o Dirección de Residencia</label>
                  <input
                    type="text"
                    required
                    placeholder="Ej. Barrio, Ciudad (ej. Palermo, CABA)"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    className="w-full text-xs p-2.5 rounded-xl bg-white border border-stone-300 focus:outline-none focus:ring-2 focus:ring-amber-500 text-stone-800"
                  />
                </div>
              </div>

              {/* Shelter specific questions */}
              <div className="space-y-3">
                <span className="text-xs font-bold text-stone-700 uppercase tracking-wider block">
                  {questions.length > 0 ? '2. Cuestionario del refugio' : '2. Mensaje de presentación para el refugio'}
                </span>

                {questions.length === 0 ? (
                  <div className="p-3 bg-amber-50/40 rounded-xl border border-amber-100">
                    <label className="block text-xs font-semibold text-stone-800 mb-1.5">
                      Cuéntale a {pet.shelterName} sobre tu hogar, disponibilidad y experiencia <span className="text-rose-500">*</span>
                    </label>
                    <textarea
                      required
                      rows={3}
                      placeholder="Describe tu vivienda, quienes conviven contigo y por qué te gustaría adoptar..."
                      value={answers['presentacion'] || ''}
                      onChange={(e) => handleAnswerChange('presentacion', e.target.value)}
                      className="w-full text-xs p-2.5 rounded-lg bg-white border border-stone-300 focus:outline-none focus:ring-2 focus:ring-amber-500 text-stone-800"
                    />
                  </div>
                ) : (
                  questions.map((q, idx) => (
                    <div key={q.id} className="p-3 bg-amber-50/40 rounded-xl border border-amber-100">
                      <label className="block text-xs font-semibold text-stone-800 mb-1.5">
                        {idx + 1}. {q.questionText} {q.required && <span className="text-rose-500">*</span>}
                      </label>

                      {q.type === 'text' && (
                        <textarea
                          required={q.required}
                          rows={2}
                          placeholder="Escribe tu respuesta detallada aquí..."
                          value={answers[q.id] || ''}
                          onChange={(e) => handleAnswerChange(q.id, e.target.value)}
                          className="w-full text-xs p-2.5 rounded-lg bg-white border border-stone-300 focus:outline-none focus:ring-2 focus:ring-amber-500 text-stone-800"
                        />
                      )}

                      {q.type === 'boolean' && (
                        <div className="flex gap-4 mt-1">
                          <label className="flex items-center gap-1.5 text-xs text-stone-700 cursor-pointer">
                            <input
                              type="radio"
                              name={q.id}
                              required={q.required}
                              checked={answers[q.id] === true}
                              onChange={() => handleAnswerChange(q.id, true)}
                              className="text-amber-600 focus:ring-amber-500"
                            />
                            <span>Sí, de acuerdo</span>
                          </label>
                          <label className="flex items-center gap-1.5 text-xs text-stone-700 cursor-pointer">
                            <input
                              type="radio"
                              name={q.id}
                              checked={answers[q.id] === false}
                              onChange={() => handleAnswerChange(q.id, false)}
                              className="text-amber-600 focus:ring-amber-500"
                            />
                            <span>No</span>
                          </label>
                        </div>
                      )}

                      {q.type === 'choice' && (
                        <select
                          required={q.required}
                          value={answers[q.id] || ''}
                          onChange={(e) => handleAnswerChange(q.id, e.target.value)}
                          className="w-full text-xs p-2.5 rounded-lg bg-white border border-stone-300 focus:outline-none focus:ring-2 focus:ring-amber-500 text-stone-800"
                        >
                          <option value="">Selecciona una opción...</option>
                          {q.options?.map((opt, oIdx) => (
                            <option key={oIdx} value={opt}>{opt}</option>
                          ))}
                        </select>
                      )}
                    </div>
                  ))
                )}
              </div>

              {/* Submit button */}
              <div className="pt-3">
                <button
                  type="submit"
                  className="w-full py-3 px-4 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-sm transition-colors"
                >
                  <Send className="w-4 h-4" />
                  <span>Enviar Postulación Formal</span>
                </button>
                <p className="text-center text-[11px] text-stone-400 mt-2">
                  Tus datos son compartidos exclusivamente con {pet.shelterName} para evaluar la adopción responsable.
                </p>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
};
