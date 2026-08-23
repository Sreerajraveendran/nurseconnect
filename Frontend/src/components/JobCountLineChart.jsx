import React, { useEffect, useMemo } from "react";
import {
    LineChart,
    Line,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    Legend,
    ResponsiveContainer,
} from "recharts";
import { useApplicationCountStore } from "../Zustand/zustanditems";

const JobCountLineChart = () => {
    const { applicationCounts, fetchApplicationCounts, loading, error } = useApplicationCountStore()

    useEffect(() => {
        fetchApplicationCounts();
    }, [fetchApplicationCounts]);

    // Extract unique job titles
    const allJobTitles = useMemo(() => {
        if (!applicationCounts || !Array.isArray(applicationCounts)) return [];
        const titles = new Set();
        applicationCounts.forEach((item) => titles.add(item.jobTitle));
        return Array.from(titles);
    }, [applicationCounts]);

    const formattedData = useMemo(() => {
        if (!applicationCounts || !Array.isArray(applicationCounts)) return [];

        const groupedByDate = {};

        applicationCounts.forEach(({ jobTitle, count, date }) => {
            if (!groupedByDate[date]) groupedByDate[date] = {};
            groupedByDate[date][jobTitle] = (groupedByDate[date][jobTitle] || 0) + count;
        });

        const data = Object.entries(groupedByDate).map(([date, jobs]) => {
            const entry = { date };
            allJobTitles.forEach((title) => {
                entry[title] = jobs[title] || 0;
            });
            return entry;
        });

        // ✅ Sort from oldest to newest using actual date values
        return data.sort((a, b) => {
            const [dayA, monthA, yearA] = a.date.split("-").map(Number);
            const [dayB, monthB, yearB] = b.date.split("-").map(Number);
            const dateA = new Date(yearA, monthA - 1, dayA);
            const dateB = new Date(yearB, monthB - 1, dayB);
            return dateA - dateB;
        });
    }, [applicationCounts, allJobTitles]);


    return (
        <div className="w-full h-96 p-6 bg-white rounded-xl shadow-md">
            <h2 className="text-xl font-bold mb-4">📊 Applications Per Job Over Time</h2>
            {loading ? (
                <p>Loading...</p>
            ) : (
                <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={formattedData} margin={{ top: 10, right: 30, left: 0, bottom: 5 }}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="date" />
                        <YAxis allowDecimals={false} />
                        <Tooltip />
                        <Legend />
                        {allJobTitles.map((title, index) => (
                            <Line
                                key={title}
                                type="monotone"
                                dataKey={title}
                                stroke={["#4F46E5", "#10B981", "#F59E0B", "#EF4444", "#6366F1"][index % 5]}
                                strokeWidth={2}
                                dot={{ r: 3 }}
                            />
                        ))}
                    </LineChart>
                </ResponsiveContainer>
            )}
        </div>
    );
};

export default JobCountLineChart;
