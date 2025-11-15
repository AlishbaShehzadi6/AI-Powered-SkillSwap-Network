
/***********************
 * Post recommedation using cosine similarity.
 * User's desired skills will be matched with the post hashtags.
 * 
 * The issue is that the user may not have set any desired skills.
 * The post author may have use irrelevant hashtags.
************************/

const cosineSimilarity = (vec1, vec2) => {
    const dotProduct = vec1.reduce((sum, v, i) => sum + v * vec2[i], 0);
    const mag1 = Math.sqrt(vec1.reduce((sum, v) => sum + v * v, 0));
    const mag2 = Math.sqrt(vec2.reduce((sum, v) => sum + v * v, 0));
    return dotProduct / (mag1 * mag2);
};
  
  const allSkills = ['React', 'Node', 'MongoDB', 'Python', 'DataScience', 'MachineLearning', 'Tailwind', 'Firebase', 'Express'];
  
  const vectorize = (items) => {
    return allSkills.map(skill => items.includes(skill) ? 1 : 0);
  };
  
  const users = [
    { id: 'u1', desiredSkills: ['React', 'Node', 'MongoDB'] },
  ];
  
  const posts = [
    { id: 'p1', hashtags: ['React', 'Node'] },
    { id: 'p2', hashtags: ['Python', 'MachineLearning'] },
    { id: 'p3', hashtags: ['React', 'Tailwind'] },
    { id: 'p4', hashtags: ['MongoDB', 'Express'] },
    { id: 'p5', hashtags: ['Firebase', 'React'] },
  ];
  
  const targetUser = users[0];
  const userVector = vectorize(targetUser.desiredSkills);
  
const similarities = posts.map(post => {
const postVector = vectorize(post.hashtags);
return {
    postId: post.id,
    similarity: cosineSimilarity(userVector, postVector)
};
});

const sortedPosts = similarities.sort((a, b) => b.similarity - a.similarity);
console.log(sortedPosts);  