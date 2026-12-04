interface HomeProps {
    userName: string;
    location: string;
    temperature: number;
    frequentationStatus: string;
}

export function HomeView({
                         userName,
                         location,
                         temperature,
                         frequentationStatus,
                     }: HomeProps) {
    return (
        <div className="min-h-screen bg-[#121212] text-[#f0f0f0] flex justify-center p-4">
            <main className="w-full max-w-sm border border-[#666666] rounded-2xl px-5 py-6 flex flex-col">
                <header>
                    <h1 className="text-xl font-medium text-left">Surfrider</h1>
                    <h2 className="text-2xl font-normal text-center my-6">
                        Welcome, {userName} !
                    </h2>
                </header>

                <div className="flex flex-col items-center gap-6">
                    {/* Section Weather */}
                    <section className="w-full flex flex-col items-center">
                        <h3 className="text-lg font-normal mb-2">Weather</h3>
                        <div className="w-full max-w-[240px] h-48 border border-[#666666] rounded-[14px] p-4 flex flex-col justify-between items-center">
                            <p className="text-lg">{location}</p>
                            <div className="flex items-center justify-center gap-4 my-auto">
                <span className="text-5xl leading-none" role="img" aria-label="Soleil">
                  ☀️
                </span>
                                <span className="text-2xl font-medium">{temperature}°C</span>
                            </div>
                        </div>
                    </section>

                    <section className="w-full flex flex-col items-center">
                        <h3 className="text-lg font-normal mb-2">Frequentation</h3>
                        <div className="w-full max-w-[240px] h-48 border border-[#666666] rounded-[14px] p-4 flex flex-col justify-between items-center">
                            <p className="text-lg">On location</p>
                            <span className="text-5xl leading-none" role="img" aria-label="Surfeur">
                🏄
              </span>
                            <p className="text-lg">{frequentationStatus}</p>
                        </div>
                    </section>
                </div>
            </main>
        </div>
    );
}
